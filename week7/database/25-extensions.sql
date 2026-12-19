grant create on schema erp2 to erp2_owner;
-- Additive extension. No login credentials or tenant seed data.
set local role erp2_owner;
alter table erp2.release add column allow_untracked boolean not null default false,
 add column canary_actor uuid, add column canary_site uuid, add column canary_key uuid,
 add column canary_kind text, add column canary_digest text, add column canary_until timestamptz,
 add foreign key(canary_actor,canary_site) references erp2.members(actor,site),
 add check(num_nonnulls(canary_actor,canary_site,canary_key,canary_kind,canary_digest,canary_until)=0 or
 (not writable and num_nonnulls(canary_actor,canary_site,canary_key,canary_kind,canary_digest,canary_until)=6
 and canary_digest ~ '^[0-9a-f]{64}$' and canary_kind in ('threshold','count','receiving','fifo','fefo','waste','reverse')));
create table erp2.journal(
 site uuid not null,id uuid primary key,actor uuid not null,kind text not null,entity uuid not null,
 prior jsonb,detail jsonb not null,tx uuid unique,undo uuid unique,stamp timestamptz not null default clock_timestamp(),
 foreign key(site,id) references erp2.requests(site,id),foreign key(actor,site) references erp2.members(actor,site),
 foreign key(site,tx) references erp2.ledger(site,id),foreign key(site,undo) references erp2.ledger(site,id));
create table erp2.stewards(actor uuid primary key,anchor uuid not null,foreign key(actor,anchor) references erp2.members(actor,site));
create table erp2.invites(site uuid not null,id uuid primary key,address text not null,assigned uuid,unique(site,address),foreign key(site,id) references erp2.requests(site,id));
create table erp2.protected_members(site uuid,actor uuid,primary key(site,actor),foreign key(actor,site) references erp2.members(actor,site));
do $$ declare t text;begin
foreach t in array array['journal','stewards','invites','protected_members'] loop
execute format('alter table erp2.%I enable row level security',t);
execute format('alter table erp2.%I force row level security',t);
execute format('revoke all on erp2.%I from public,anon,authenticated,erp2_login',t);
execute format('create policy scoped on erp2.%I to erp2_exec using(%I::text=current_setting(''erp2.site'',true)) with check(%I::text=current_setting(''erp2.site'',true))',t,case when t='stewards' then 'anchor' else 'site' end,case when t='stewards' then 'anchor' else 'site' end);
end loop;
end $$;
alter table erp2.ingredients add column revision int not null default 0;
alter table erp2.suppliers add column revision int not null default 0;
alter table erp2.sites add column revision int not null default 0;
alter table erp2.members add column revision int not null default 0;
create unique index supplier_names on erp2.suppliers(site,lower(btrim(regexp_replace(normalize(name,NFC),'[[:space:]]+',' ','g')) collate "C"));
create unique index site_names on erp2.sites(lower(btrim(regexp_replace(normalize(name,NFC),'[[:space:]]+',' ','g')) collate "C"));
grant select on erp2.journal,erp2.stewards,erp2.invites,erp2.protected_members to erp2_exec;
grant insert on erp2.journal,erp2.invites,erp2.suppliers,erp2.actors,erp2.members,erp2.sites to erp2_exec;
grant update(assigned) on erp2.invites to erp2_exec;
grant update(name,category,revision) on erp2.ingredients to erp2_exec;
grant update(name,phone,contact_email,active,revision) on erp2.suppliers to erp2_exec;
grant update(name,zone,revision) on erp2.sites to erp2_exec;
grant update(authority,revision) on erp2.members to erp2_exec;
grant update(released,release_evidence) on erp2.holds to erp2_exec;
set local role erp2_owner;
create policy manage_members on erp2.members for insert to erp2_exec with check(true);
create policy change_members on erp2.members for update to erp2_exec using(true) with check(true);
create policy manage_sites on erp2.sites for insert to erp2_exec with check(true);
create policy change_sites on erp2.sites for update to erp2_exec using(true) with check(true);
create policy manage_actors on erp2.actors for insert to erp2_exec with check(true);
reset role;
revoke create on schema erp2 from erp2_owner;
-- Only a recorded invitation can be resolved. Never return credentials or arbitrary Auth records.
create function erp2.confirmed_recipient(k uuid,s uuid) returns uuid language sql security definer stable set search_path=pg_catalog,pg_temp as $$
select u.id from erp2.invites i join auth.users u on lower(u.email)=i.address
where i.id=k and i.site=s and s::text=current_setting('erp2.site',true) and u.invited_at is not null and u.email_confirmed_at is not null and u.deleted_at is null and coalesce(u.banned_until,now())<=now()
$$;
revoke all on function erp2.confirmed_recipient(uuid,uuid) from public,anon,authenticated,erp2_login;
grant execute on function erp2.confirmed_recipient(uuid,uuid) to erp2_exec;
grant create on schema erp2 to erp2_exec;
set local role erp2_exec;
set local search_path=erp2,pg_catalog;
create or replace view lots with(security_invoker=true) as
select s.*,l.day,l.expiry,l.seq,l.stamp,l.supplier,s.recognized-coalesce((select sum(a.qty) from allocations a where a.site=s.site and a.source=s.id and a.ingredient=s.ingredient and not exists(select from journal j where j.site=a.site and j.undo=a.tx)),0) remaining
from sources s left join ledger l on (s.site,s.ingredient,s.receipt)=(l.site,l.ingredient,l.id);
create function insist(ok boolean,why text) returns void language plpgsql set search_path=pg_catalog,pg_temp as $$
begin if ok is distinct from true then raise exception using errcode='P2001',message=why;end if;end $$;
reset role;
grant create on schema erp2 to erp2_exec;
set local role erp2_exec;
set local search_path=erp2,pg_catalog;
create or replace function extended(r requests,today date) returns jsonb language plpgsql set search_path=pg_catalog,erp2,pg_temp as $$
declare x jsonb:=r.raw::jsonb;k text:=r.kind;target uuid:=(x->>'target')::uuid;entry uuid:=coalesce(target,gen_random_uuid());
n text:=btrim(regexp_replace(normalize(x->>'name',NFC),'[[:space:]]+',' ','g'));rev int:=(x->>'revision')::int;onoff boolean:=(x->>'active')::boolean;
prior_state jsonb;info jsonb:=x;why text:=btrim(x->>'reason');subject_id uuid;member_id uuid;newrole text:=x->>'role';i uuid;g stock;h holds;t ledger;delta numeric;source_key uuid;undo_key uuid;tx ledger;
begin
perform insist(x->>'policy'='ext-1' and x->>'action'=k,'INVALID_POLICY');
if k in ('edit','supplier','restaurant') then perform insist(length(n) between 1 and 200,'INVALID_NAME');end if;
if k='edit' then
 select to_jsonb(v) into prior_state from ingredients v where v.site=r.site and v.id=target and v.revision=rev for update;
 perform insist(found and length(btrim(x->>'category')) between 1 and 200,'STALE_EDIT');
 update ingredients set name=n,category=x->>'category',revision=revision+1 where site=r.site and id=target;
elsif k='supplier' then
 if target is null then
 insert into suppliers(site,id,name,phone,contact_email,active) values(r.site,entry,n,nullif(x->>'phone',''),nullif(x->>'email',''),onoff);
 else
 select to_jsonb(v) into prior_state from suppliers v where v.site=r.site and v.id=target and v.revision=rev for update;
 perform insist(found,'STALE_SUPPLIER');
 update suppliers set name=n,phone=nullif(x->>'phone',''),contact_email=nullif(x->>'email',''),active=onoff,revision=revision+1 where site=r.site and id=target;
 end if;
elsif k='restaurant' then
 perform insist(exists(select from stewards where actor=r.actor and anchor=r.site),'ORG_REQUIRED');
 perform insist(exists(select from pg_timezone_names where name=x->>'zone') and ((x->>'zone') like '%/%' or x->>'zone'='UTC'),'INVALID_ZONE');
 if target is null then
 perform insist(onoff,'INITIALIZE_ACTIVE');
 insert into sites(site,name,zone) values(entry,n,x->>'zone');
 insert into members(actor,site,authority,active) values(r.actor,entry,'admin',true);
 else
 select to_jsonb(v) into prior_state from sites v where v.site=target and revision=rev for update;
 perform insist(found,'STALE_RESTAURANT');
 perform insist(not exists(select from stewards where anchor=target) or onoff,'STEWARD_ANCHOR');
 perform set_config('erp2.site',target::text,true);
 perform insist(not exists(select from requests where site=target and id<>r.id and state in ('PREPARED','DISPATCHING')),'UNRESOLVED_REQUEST');
 perform insist(onoff or (not exists(select from stock where blocked or l<>0) and not exists(select from holds where released is null)),'RESTAURANT_NOT_CLEAR');
 update sites set name=n,zone=x->>'zone',active=onoff,revision=revision+1 where site=target;
 perform set_config('erp2.site',r.site::text,true);
 end if;
 info:=info||jsonb_build_object('effective_at',clock_timestamp());
elsif k='invite' then
 perform insist(x->>'email' ~ '^[^ @]+@[^ @]+[.][^ @]+$','INVALID_EMAIL');
 entry:=r.id;
 insert into invites(site,id,address) values(r.site,r.id,lower(x->>'email'));
elsif k in ('assign','member') then
 perform insist(newrole in ('viewer','operator','admin'),'INVALID_ROLE');
 if k='assign' then
 select confirmed_recipient(id,r.site) into subject_id from invites where site=r.site and id=target and assigned is null for update;
 perform insist(subject_id is not null,'INVITATION_NOT_CONFIRMED');
 insert into actors(subject) values(subject_id) on conflict do nothing;
 select actor into strict member_id from actors where subject=subject_id;
 perform insist(member_id<>r.actor,'SELF_CHANGE');
 insert into members(actor,site,authority,active) values(member_id,r.site,newrole,true);
 update invites set assigned=member_id where id=target and site=r.site;
 entry:=member_id;
 else
 perform insist(target<>r.actor and not exists(select from protected_members where site=r.site and actor=target) and not exists(select from stewards where actor=target),'PROTECTED_MEMBER');
 select to_jsonb(v) into prior_state from members v where v.site=r.site and v.actor=target and revision=rev for update;
 perform insist(found,'STALE_MEMBER');
 perform insist(not exists(select from requests where actor=target and state in ('PREPARED','DISPATCHING')),'UNRESOLVED_REQUEST');
 update members set authority=newrole,active=onoff,revision=revision+1 where site=r.site and actor=target;
 perform insist(exists(select from members where site=r.site and authority='admin' and active),'LAST_ADMIN');
 end if;
else
 perform insist(length(why) between 3 and 300,'REASON_REQUIRED');
 i:=target;
 if k='reverse' then
 select * into t from ledger where site=r.site and id=target;
 perform insist(found and t.origin in ('LIVE','COUNT') and t.request is not null and not exists(select from journal where undo=target),'NOT_REVERSIBLE');
 i:=t.ingredient;
 elsif k in ('note','releasehold') then
 select * into h from holds where id=target and site=r.site and released is null;
 perform insist(found,'HOLD_UNAVAILABLE');i:=h.ingredient;
 end if;
 perform 1 from ingredients where id=i and site=r.site for update;
 select * into g from stock where id=i and site=r.site;
 perform insist(found,'UNKNOWN_ITEM');
 prior_state:=jsonb_build_object('balance',g.l::text,'tracked',g.t::text,'legacy',g.u::text,'difference',g.d::text);
 if k='hold' then
 perform insist(not g.held,'ALREADY_HELD');entry:=gen_random_uuid();
 insert into holds(site,ingredient,id,reason,evidence) values(r.site,i,entry,why,x->>'evidence');
 elsif k='releasehold' then
 perform insist(g.d=0 and g.tracked and not g.bad and g.l>=0 and exists(select from journal where entity=target and kind='note'),'UNRESOLVED_HOLD');
 update holds set released=clock_timestamp(),release_evidence=why||' / '||(x->>'evidence') where id=target and site=r.site and released is null;
 perform insist(found,'STALE_HOLD');
 elsif k='note' then null;
 elsif k in ('count','reverse') then
 perform insist(not g.blocked and g.active,'INVENTORY_HELD');
 if k='count' then
 perform insist((x->>'expected')::numeric=g.l and (x->>'counted')::numeric>=0,'STALE_COUNT');
 delta:=(x->>'counted')::numeric-g.l;
 source_key:=(x->>'source')::uuid;
 perform insist(g.unit<>'each' or delta=trunc(delta),'INVALID_QUANTITY');
 if delta<0 then perform insist(exists(select from lots where ingredient=i and id=source_key and receipt is not null and day<=today and remaining>=-delta),'SOURCE_REQUIRED');
 else perform insist(delta=0 or (select allow_untracked from release),'UNTRACKED_NOT_APPROVED');perform insist(source_key is null,'UNEXPECTED_SOURCE');end if;
 else
 undo_key:=target;delta:=case when t.action='INCOMING' then -t.qty else t.qty end;
 if delta<0 then
 source_key:=t.id;
 perform insist(exists(select from lots where id=t.id and ingredient=i and remaining=t.qty) and not exists(select from allocations where source=t.id),'DOWNSTREAM_ALLOCATIONS');
 else
 perform insist((select sum(qty) from allocations al where al.tx=t.id)=t.qty,'SOURCE_MISMATCH');
 end if;
 end if;
 perform insist(abs(delta)<=9999999999.99,'INVALID_QUANTITY');
 if delta<>0 then
 insert into ledger(site,ingredient,request,action,qty,day,origin,recorded_by) values(r.site,i,r.id,case when delta>0 then 'INCOMING' else 'CONSUMPTION' end,abs(delta),today,upper(k),r.actor) returning * into tx;
 if delta<0 then insert into allocations values(r.site,i,tx.id,source_key,-delta);
 elsif k='count' then insert into sources values(r.site,i,tx.id,null,delta,'Untracked count '||r.id);end if;
 end if;
 info:=info||jsonb_build_object('delta',delta::text,'item',i);
 else perform insist(false,'UNKNOWN_ACTION');end if;
end if;
insert into journal(site,id,actor,kind,entity,prior,detail,tx,undo) values(r.site,r.id,r.actor,k,entry,prior_state,info,tx.id,undo_key);
if k in ('count','reverse') then perform insist(exists(select from stock where id=i and not blocked and l=g.l+delta),'RECONCILIATION_FAILED');end if;
return jsonb_build_object('entity',entry,'transaction_id',tx.id,'sequence',tx.seq::text,'delta',delta::text);
exception when unique_violation then raise exception using errcode='P2001',message='DUPLICATE_CONFLICT';
end $$;
create or replace function extras(a uuid,authz text,s uuid) returns jsonb language sql stable set search_path=pg_catalog,erp2,pg_temp as $$
select case when exists(select from stewards where actor=a and anchor=s) then jsonb_build_object('org',(select jsonb_agg(v order by name) from sites v)) else '{}'::jsonb end ||
case when authz='admin' then jsonb_build_object(
'revisions',(select jsonb_object_agg(id,revision) from ingredients),
'contacts',(select jsonb_agg(v order by name) from suppliers v),
'people',(select jsonb_agg(to_jsonb(m)||jsonb_build_object('locked',m.actor=a or exists(select from protected_members p where p.actor=m.actor) or exists(select from stewards where actor=m.actor))) from members m where site=s),
'invitations',(select jsonb_agg(to_jsonb(i)||jsonb_build_object('confirmed',confirmed_recipient(i.id,s) is not null)) from invites i),
'cases',(select jsonb_agg(v order by created desc) from holds v),
'journal',(select jsonb_agg(v order by stamp desc) from journal v),
'positive',(select allow_untracked from release)) else '{}'::jsonb end
$$;
create or replace function dashboard(today date) returns jsonb language sql stable set search_path=pg_catalog,erp2,pg_temp as $$
select jsonb_build_object('date',today,'units',(select jsonb_agg(code order by code) from units),
'suppliers',(select jsonb_agg(jsonb_build_object('id',id,'name',name,'active',active) order by name) from suppliers),
'items',(select jsonb_agg(jsonb_build_object('id',id,'name',name,'category',(select category from ingredients where site=g.site and id=g.id),'unit',unit,'active',active,'threshold',threshold::text,'low',l<=threshold,'balance',l::text,'tracked',t::text,'legacy',u::text,'discrepancy',d::text,'held',blocked,
'eligible',case when blocked or not active then '0.00' else coalesce((select sum(remaining) from lots where ingredient=g.id and expiry>today and day<=today),0.00)::text end) order by name) from stock g),
'holds',(select jsonb_agg(jsonb_build_object('ingredient',ingredient,'reason',reason,'created',created)) from holds where released is null),
'lots',(select jsonb_agg(jsonb_build_object('id',id,'ingredient',ingredient,'receipt',receipt,'supplier',supplier,'received',day,'expiry',expiry,'quantity',recognized::text,'remaining',remaining::text,'sequence',seq::text,'category',case when receipt is null then 'LEGACY' when expiry is null then 'Unknown' when expiry<today then 'Expired' when expiry=today then 'Today' when expiry<=today+7 then 'Upcoming' else 'Later' end) order by seq,id) from lots),
'history',(select jsonb_agg(jsonb_build_object('id',id,'ingredient',ingredient,'date',day,'stamp',stamp,'origin',origin,'direction',action,'action',case when origin in ('COUNT','REVERSE') then origin else action end,'replacement',(select raw::jsonb->>'replacement' from requests where id=l.request),'original',(select undo from journal where tx=l.id),'quantity',qty::text,'reason',reason,'supplier',supplier,'expiry',expiry,'sequence',seq::text,'request',request,'allocations',(select jsonb_agg(jsonb_build_object('source',source,'quantity',qty::text)) from allocations where tx=l.id)) order by seq desc) from ledger l),
'daily',(select jsonb_agg(jsonb_build_object('ingredient',ingredient,'date',day,'incoming',inc::text,'consumed',used::text,'waste',w::text,'adjustments',delta::text,'net',(inc-used-w+delta)::text) order by day) from
(select ingredient,day,sum(case when origin not in ('COUNT','REVERSE') and action='INCOMING' then qty else 0.00 end) inc,sum(case when origin not in ('COUNT','REVERSE') and action='CONSUMPTION' then qty else 0.00 end) used,sum(case when origin not in ('COUNT','REVERSE') and action='WASTE' then qty else 0.00 end) w,sum(case when origin in ('COUNT','REVERSE') then case when action='INCOMING' then qty else -qty end else 0.00 end) delta from ledger where day between today-89 and today group by ingredient,day) d))
$$;
create or replace function dispatch(proof text,sub uuid,tenant uuid,op text,k uuid,kind_in text,payload text,claim uuid,gen int)
returns jsonb language plpgsql security definer set search_path=pg_catalog,erp2,pg_temp as $$
declare a uuid;authz text;z text;today date;r requests;res jsonb;enabled boolean;stage_next text;item uuid;
begin
if session_user<>'erp2_login' or current_database()<>'postgres' then raise insufficient_privilege;end if;
select writable into enabled from release where ref='fzmnjhjxzscyzposwfmz' and marker='ERP-I1-3be8f3d1-ff5c-43cc-8c41-18ef09bdba2a' and version=1 and gate_hash=encode(sha256(convert_to(proof,'UTF8')),'hex') for share;
if not found then raise insufficient_privilege;end if;
select actor into a from actors where subject=sub;
if a is null then return '{"status":"DENIED"}';end if;
if op='sites' then
return jsonb_build_object('status','OK','actor',a,'sites',(select jsonb_agg(jsonb_build_object('site',site,'name',name,'zone',zone,'role',authority) order by name) from members m join sites s using(site) where m.actor=a and m.active and s.active));
end if;
if op<>'read' then perform pg_advisory_xact_lock(581337);end if;
select authority,zone into authz,z from members m join sites s using(site) where m.actor=a and site=tenant and m.active and s.active for share of m,s;
if not found then return '{"status":"DENIED"}';end if;
perform set_config('erp2.site',tenant::text,true);
today:=(clock_timestamp() at time zone z)::date;
if op='read' then return dashboard(today)||extras(a,authz,tenant)||jsonb_build_object('status','OK','actor',a,'site',tenant,'role',authz,'zone',z,'writable',enabled);end if;
if kind_in='restaurant' then
 if k is null or payload is null or not exists(select from stewards where actor=a and anchor=tenant) then return '{"status":"DENIED"}';end if;
elsif authz='viewer' or (kind_in in ('edit','supplier','restaurant','invite','assign','member','count','reverse','hold','note','releasehold') and authz<>'admin') or (kind_in in ('threshold','create','deactivate','reactivate') and authz<>'admin') or k is null or payload is null or kind_in not in ('edit','supplier','restaurant','invite','assign','member','count','reverse','hold','note','releasehold','receiving','fifo','fefo','waste','threshold','create','deactivate','reactivate') then return '{"status":"DENIED"}';end if;
if payload::jsonb ? 'replacement' and authz<>'admin' then return '{"status":"DENIED"}';end if;
-- Restrict private smoke testing to one signed operation, including retries.
if not enabled and op<>'verify' and not exists(select from release
 where canary_actor=a and canary_site=tenant and canary_key=k and canary_kind=kind_in
 and canary_until>clock_timestamp() and canary_digest=encode(sha256(convert_to(payload,'UTF8')),'hex')) then return '{"status":"PAUSED"}';end if;
if op='prepare' then
insert into requests(id,actor,site,kind,raw,digest,state) values(k,a,tenant,kind_in,payload,encode(sha256(convert_to(payload,'UTF8')),'hex'),'PREPARED') on conflict do nothing;
if found then insert into events values(tenant,k,'PREPARED',0);return '{"status":"PREPARED","fresh":true}';end if;
end if;
select * into r from requests where site=tenant and actor=a and id=k for update;
if not found then return '{"status":"UNAVAILABLE"}';end if;
if (r.kind,r.v,r.raw) is distinct from (kind_in,1,payload) then return '{"status":"REQUEST_CONFLICT"}';end if;
if r.digest<>encode(sha256(convert_to(r.raw,'UTF8')),'hex') then raise exception 'integrity';end if;
if r.state='COMMITTED' then
if r.kind in ('edit','supplier','restaurant','invite','assign','member','count','reverse','hold','note','releasehold') then
if not exists(select from journal j where j.site=tenant and j.id=k and j.actor=a and j.kind=r.kind and j.entity::text=r.result->>'entity' and j.detail @> r.raw::jsonb and j.tx::text is not distinct from (r.result->>'transaction_id') and (j.tx is null or exists(select from ledger where id=j.tx and request=k and seq::text=r.result->>'sequence'))) then raise exception 'integrity';end if;
elsif kind_in in ('receiving','fifo','fefo','waste') then
if not exists(select from ledger l where l.request=k and l.site=tenant and l.id::text=r.result->>'transaction_id' and l.ingredient::text=r.raw::jsonb->>'ingredient_id' and l.seq::text=r.result->>'sequence' and l.action=r.raw::jsonb->>'action' and l.qty=(r.raw::jsonb->>'quantity')::numeric and l.supplier is not distinct from (r.raw::jsonb->>'supplier_id')::uuid and l.expiry is not distinct from (r.raw::jsonb->>'expires_on')::date and l.reason is not distinct from (r.raw::jsonb->>'waste_reason') and case when l.action='INCOMING' then exists(select from sources where receipt=l.id and recognized=l.qty) else l.qty=(select sum(qty) from allocations where tx=l.id) end) then raise exception 'integrity';end if;
elsif not exists(select from changes where id=k and site=tenant and kind=kind_in and ingredient::text=r.result->>'ingredient') then raise exception 'integrity';end if;
return r.result||'{"status":"RECOVERED_COMMITTED"}'::jsonb;
end if;
if r.state='REJECTED' then return r.result;end if;
if op in ('prepare','verify') then return jsonb_build_object('status',r.state,'generation',r.generation,'digest',r.digest,'recoverable',r.state='PREPARED' or r.lease<=clock_timestamp());end if;
if op in ('claim','retry') then
if r.state<>'PREPARED' and (op<>'retry' or r.lease>clock_timestamp()) then return '{"status":"PENDING"}';end if;
if claim is null or exists(select from journal where id=k) or exists(select from ledger where request=k) or exists(select from changes where id=k) then raise exception 'unreconciled';end if;
update requests set state='DISPATCHING',generation=generation+1,worker=claim,lease=clock_timestamp()+interval '15 seconds' where id=k returning generation into gen;
insert into events values(tenant,k,'DISPATCHING',gen);
return jsonb_build_object('status','DISPATCHING','generation',gen);
end if;
if op<>'apply' or r.state<>'DISPATCHING' or r.worker is distinct from claim or r.generation is distinct from gen or r.lease<=clock_timestamp() then return '{"status":"FENCED"}';end if;
begin
 if r.raw::jsonb ? 'replacement' then
 perform insist(exists(select from journal j join ledger l on j.undo=l.id and l.site=j.site where j.id=(r.raw::jsonb->>'replacement')::uuid and j.site=r.site and j.kind='reverse'
 and l.ingredient::text=coalesce(r.raw::jsonb->>'ingredient_id',r.raw::jsonb->>'target')
 and (case when l.origin='COUNT' then 'count' else l.action end)=r.raw::jsonb->>'action')
 and not exists(select from requests q where q.site=r.site and q.state='COMMITTED' and q.raw::jsonb->>'replacement'=r.raw::jsonb->>'replacement'),'INVALID_REPLACEMENT');
 end if;
 if r.kind in ('edit','supplier','restaurant','invite','assign','member','count','reverse','hold','note','releasehold') then res:=extended(r,today);else res:=apply(r,today);end if;stage_next:='COMMITTED';
exception when sqlstate 'P2001' then
 stage_next:='REJECTED';res:=jsonb_build_object('reason',sqlerrm);
end;
res:=res||jsonb_build_object('status',stage_next,'request_id',k,'digest',r.digest,'site',tenant);
update requests set state=stage_next,result=res where id=k and worker=claim and generation=gen and lease>clock_timestamp();
if not found then raise exception 'expired';end if;
insert into events values(tenant,k,stage_next,gen);
return res;
end $$;
revoke execute on all functions in schema erp2 from public,anon,authenticated;
grant execute on function dispatch(text,uuid,uuid,text,uuid,text,text,uuid,int) to erp2_login;
reset role;
revoke create on schema erp2 from erp2_exec;

revoke execute on all functions in schema erp2 from service_role;

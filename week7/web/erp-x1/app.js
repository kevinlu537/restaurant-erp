import {intent} from './intent.mjs'
import {cents,format} from './exact.js'
const $=q=>document.querySelector(q),app=$('#app'),session=$('#session')
const html=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[c])
const notice=v=>{$('#notice').textContent=v}
const ref='fzmnjhjxzscyzposwfmz',root='https://'+ref+'.supabase.co',route='/functions/v1/erp-gateway-v2'
const prefix='gateway:erp2:production:'+ref+':v2:'
let key,auth,actor,site,sites=[],data,epoch=0,timer,page='Overview',busy=false,days=30,selected=[],mode='both',filter='',item='',operation='receiving',showInactive=false
const money=n=>(n<0n?'-':'')+(n<0n?-n:n)/100n+'.'+String((n<0n?-n:n)%100n).padStart(2,'0')
const date=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10)
const names=id=>data.items.find(i=>i.id===id)
const btn=(text,action,cls='')=>'<button type="button" class="'+cls+'" data-do="'+action+'">'+html(text)+'</button>'
const tag=(text,on=false)=>'<span class="tag '+(on?'alert':'')+'">'+html(text)+'</span>'
const options=(rows,id)=>rows.map(([v,l])=>'<option value="'+html(v)+'" '+(v===id?'selected':'')+'>'+html(l)+'</option>').join('')
const table=(labels,rows)=>'<div class="scroll"><table><thead><tr>'+labels.map(x=>'<th>'+html(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p>No records in this selection.</p>')+'</div>'
const cards=rows=>'<div class="cards">'+rows.map(([k,v])=>'<article>'+html(k)+'<strong>'+html(v)+'</strong></article>').join('')+'</div>'
const safe=async fn=>{try{await fn()}catch(e){if(e.name!=='AbortError')notice(e.message==='Invalid request'?'Check the quantity, date and required fields.':e instanceof Feedback?e.message:'Connection interrupted. Verify any pending request before continuing.')}}
class Feedback extends Error{}
const ensure=g=>{if(g!==epoch)throw new DOMException('Context changed','AbortError')}
async function post(url,body,token){
 const g=epoch
 const headers={apikey:key,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 const r=await fetch(root+url,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000)})
 const v=await r.json().catch(()=>({}))
 ensure(g)
 if(url===route&&r.status===401){reset();throw new Feedback('Session expired. Please sign in again.')}
 if(url!==route&&!r.ok)throw new Feedback('Sign-in or session verification failed.')
 return v
}
function setAuth(a){
 if(!a.access_token||!a.refresh_token)throw new Feedback('Invalid session.')
 auth=a;clearTimeout(timer)
 const g=epoch
 timer=setTimeout(()=>safe(async()=>{
 try{const v=await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:auth.refresh_token});if(v.user.id!==auth.user.id)throw Error();setAuth(v)}
 catch{if(g===epoch){reset();notice('Session expired. Please sign in again.')}}
 }),Math.max(5000,(a.expires_at*1000-Date.now()-90000)))
}
function reset(){
 epoch++;clearTimeout(timer);auth=actor=site=data=null;sites=[];busy=false;session.innerHTML=''
 app.innerHTML='<section class="login"><small>RESTAURANT OPERATIONS</small><h1>Welcome back</h1><p>Sign in with your invited account to manage restaurant inventory.</p><form id="login"><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button>Sign in</button></form><p>Need access or a reset? Contact your restaurant administrator for a verified link.</p></section>'
 notice('')
}
const api=b=>post(route,b,auth.access_token)
async function login(f){
 const a=await post('/auth/v1/token?grant_type=password',Object.fromEntries(f))
 setAuth(a)
 const v=await api({op:'sites'})
 if(v.status!=='OK'){reset();throw new Feedback('No authorized account mapping.')}
 actor=v.actor;sites=v.sites||[]
 choose()
}
function choose(){
 epoch++;setAuth(auth);data=site=null;item=filter='';days=30;mode='both';operation='receiving';selected=[];page='Overview';showInactive=false
 session.innerHTML=btn('Sign out','logout')
 app.innerHTML='<section class="login"><h1>Select a restaurant</h1>'+sites.map(s=>btn(s.name+' · '+s.role,'site:'+s.site)).join('')+(sites.length?'':'No active membership.')+'</section>'
 notice('')
}
async function load(msg=''){
 notice('Loading inventory…')
 const v=await api({op:'read',site})
 if(v.status==='DENIED'){choose();throw new Feedback('Access denied. Check your membership.')}
 if(v.status!=='OK'||v.site!==site||v.actor!==actor)throw new Feedback('Cannot verify restaurant data. Refresh to try again.')
 for(const k of ['items','lots','daily','history','holds','suppliers'])v[k]??=[]
 data=v
 if(!names(item)?.active)item=v.items.find(x=>x.active)?.id||''
 if(!selected.length)selected=v.items.slice(0,1).map(x=>x.id)
 render();notice(msg||(!data.writable?'Writes are paused.':''))
}
const ns=()=>prefix+actor+':'+site+':'
function pending(){
 const list=[]
 for(const k of Object.keys(localStorage).filter(k=>k.startsWith(ns()))){
 try{
 const x=JSON.parse(localStorage.getItem(k))
 if(x.ns!==ns()||x.b.site!==site||x.b.op!=='submit'||ns()+x.b.body.request_id!==k||x.raw!==intent(x.b.kind,x.b.body))throw Error()
 list.push(x)
 }catch{list.push({invalid:true})}
 }
 return list
}
async function send(b,action='submit'){
 const raw=intent(b.kind,b.body),k=ns()+b.body.request_id
 const value={b,ns:ns(),raw}
 if(action==='submit'){
 if(pending().some(p=>p.raw===raw&&p.b.kind===b.kind))throw new Feedback('This operation is pending. Open Recovery to verify it first.')
 localStorage.setItem(k,JSON.stringify(value))
 }
 const g=epoch,original=localStorage.getItem(k)
 const stored=JSON.parse(original)
 const settle=fn=>navigator.locks.request(k,()=>{
 ensure(g)
 const current=localStorage.getItem(k)
 if(!current)return
 const latest=JSON.parse(current)
 if(latest.ns!==stored.ns||latest.raw!==raw||latest.b.kind!==b.kind||latest.b.body.request_id!==b.body.request_id||latest.b.site!==site||intent(latest.b.kind,latest.b.body)!==raw)throw new Feedback('Saved request changed. Contact your administrator.')
 fn(current)
 })
 if(stored.raw!==raw||stored.ns!==ns())throw new Feedback('Request quarantined.')
 notice('Checking the authoritative request…')
 const v=await api({...b,op:action})
 if(['COMMITTED','RECOVERED_COMMITTED','REJECTED'].includes(v.status)){
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),n=>n.toString(16).padStart(2,'0')).join('')
 if(v.request_id!==b.body.request_id||v.site!==site||stored.ns!==ns()||v.digest!==digest)throw new Feedback('Result mismatch. Keep the request for review.')
 await settle(()=>localStorage.removeItem(k));ensure(g)
 if(b.kind==='restaurant'){const result=await api({op:'sites'});if(result.status==='OK')sites=result.sites}
 if(b.kind==='invite'&&v.status!=='REJECTED')return load('Approval recorded. Email delivery '+(v.delivery||'unconfirmed')+'.')
 return load(v.status==='REJECTED'?'Rejected · '+v.reason.replaceAll('_',' ').toLowerCase():'Recorded · '+(v.sequence||b.kind))
 }
 if(v.status==='DENIED'){choose();throw new Feedback('Access denied. Your saved request has been retained.')}
 stored.verified=action==='verify'&&v.recoverable===true
 stored.status=v.status||'Unknown'
 await settle(current=>{if(current===original)localStorage.setItem(k,JSON.stringify(stored))});ensure(g)
 if(!localStorage.getItem(k))return load('Request resolved in another tab.')
 page='Recovery';render();notice('Request retained · '+stored.status)
}
window.addEventListener('storage',e=>{
 if(!busy&&data&&page==='Recovery'&&e.key?.startsWith(ns()))render()
})
function recovery(){
 return (pending().length?'':'<p>No pending requests to recover.</p>')+'<p>This page lists unresolved requests from this browser and account. Verify first. Recovery always uses the original key and intent. Pending entries survive sign-out on this device.</p>'+table(['Operation','Request ID','Status','Actions'],pending().map(x=>x.invalid?['Quarantined','—','Invalid','Contact administrator']:[html(x.b.kind),html(x.b.body.request_id),html(x.status||'Unconfirmed'),btn('Verify','verify:'+x.b.body.request_id)+(x.verified?btn('Recover','recover:'+x.b.body.request_id):'')]))
}
function inventory(){
 return '<label class="inactive-toggle"><input type="checkbox" id="show-inactive" '+(showInactive?'checked':'')+'>Show inactive ingredients</label>'+table(['Ingredient','Category','Unit','Balance','Tracked','Eligible dated','Legacy','Discrepancy','Threshold','Status'],data.items.filter(i=>showInactive||i.active).map(i=>[html(i.name),html(i.category),html(i.unit),format(i.balance),format(i.tracked),format(i.eligible),format(i.legacy),format(i.discrepancy),i.threshold===null?'Unset':format(i.threshold),tag(!i.active?'Inactive':i.held?'Held':i.low?'Low stock':'Active',i.held||i.low)]))
}
function overview(){
 const active=data.items.filter(i=>i.active),w=data.history.filter(x=>x.action==='WASTE'&&x.date>=date(data.date,-29)&&x.date<=data.date)
 return cards([['Active ingredients',active.length],['Low stock',active.filter(i=>i.low).length],['Waste · 30 days',w.length],['Upcoming lots · 7 days',data.lots.filter(x=>x.category==='Upcoming'&&cents(x.remaining)>0n).length]])+'<h2>Current stock</h2>'+inventory()+'<p>Low stock includes balances equal to the threshold. Same-day and expired receipts cannot be consumed. Undated lots require FIFO confirmation. Held items and legacy stock are unavailable.</p><h2>Reconciliation holds</h2>'+table(['Ingredient','Reason','Recorded'],data.holds.map(x=>[html(names(x.ingredient).name),html(x.reason),html(x.created)]))
}
function batches(){
 const types=['Expired','Today','Upcoming','Later','Unknown','LEGACY']
 return cards(types.map(t=>[t,data.lots.filter(l=>l.category===t&&cents(l.remaining)>0n).length]))+'<p>Open lots by expiry. Upcoming covers tomorrow through the seventh calendar day. Legacy balances have no attributed receipt.</p>'+table(['Ingredient','Received','Expiry','Status','Remaining','Recognized','Supplier','Source'],data.lots.map(l=>[html(names(l.ingredient).name),html(l.received||'—'),html(l.expiry||'—'),tag(l.category,['Expired','Today'].includes(l.category)),format(l.remaining)+' '+html(names(l.ingredient).unit),format(l.quantity),html(data.suppliers.find(x=>x.id===l.supplier)?.name||'—'),html(l.id)]))+expirations()
}
function movement(){
 const i=names(item)
 const eligible=data.lots.filter(x=>x.ingredient===item&&x.receipt&&cents(x.remaining)>0n&&(operation==='waste'||operation==='fifo'&&!x.expiry))
 const rows=eligible.map(x=>[html(x.received)+' · '+html(x.id),html(x.expiry||'Undated'),format(x.remaining),'<input name="q-'+x.id+'" aria-label="Source quantity '+x.id+'" inputmode="decimal" placeholder="0.00">'+(operation==='fifo'?'<input name="e-'+x.id+'" placeholder="Evidence reference" maxlength="256">':'')])
 return '<form id="movement"><div class="fields"><label>Operation<select id="kind">'+options([['receiving','Receive stock'],['fifo','Consume · FIFO'],['fefo','Consume · FEFO'],['waste','Record waste']],operation)+'</select></label><label>Ingredient<select required id="item">'+options(data.items.filter(i=>i.active).map(i=>[i.id,i.name+' · '+i.unit]),item)+'</select></label><label>Quantity '+html(i?.unit)+'<input required inputmode="decimal" name="quantity"></label>'+
 (operation==='receiving'?'<label>Supplier<select name="supplier">'+options([['','No supplier'],...data.suppliers.filter(s=>s.active).map(s=>[s.id,s.name])])+'</select></label><label>Expiration date<input type="date" name="expiry" min="'+data.date+'"></label>':operation==='waste'?'<label>Waste reason<select name="reason">'+options(['spoiled','damaged','other'].map(x=>[x,x]))+'</select></label>':'')+'</div>'+
 replacement(item,operation)+(i?'<p>Balance '+format(i.balance)+' · Eligible dated '+format(i.eligible)+' · Legacy '+format(i.legacy)+(i.held?' · Held':'')+'</p>':'<p>No active ingredients.</p>')+
 (['fifo','waste'].includes(operation)?'<h2>'+(operation==='fifo'?'Optional undated confirmations':'Allocate waste by source')+'</h2>'+table(['Receipt','Expiration','Remaining','Quantity'],rows):'')+
 '<button '+(!i||i.held||!data.writable?'disabled':'')+'>Record movement</button></form>'
}
function manage(){
 return '<h2>Add ingredient</h2><form class="fields" id="create"><label>Name<input name="name" required maxlength="200"></label><label>Category<input name="category" maxlength="200" required></label><label>Unit<select name="unit">'+options(data.units.map(u=>[u,u]))+'</select></label><button>Add ingredient</button></form><h2>Shared thresholds and lifecycle</h2>'+table(['Ingredient','Balance','Threshold','Lifecycle'],data.items.map(i=>[html(i.name),format(i.balance)+' '+html(i.unit),i.active?'<form class="line" data-item="'+i.id+'"><input aria-label="Threshold for '+html(i.name)+'" name="quantity" value="'+html(i.threshold)+'" required inputmode="decimal"><button>Save</button></form>'+btn('Reset','reset:'+i.id):'—',i.held?'Held':btn(i.active?'Deactivate':'Reactivate',(i.active?'deactivate:':'reactivate:')+i.id)]))
}
function history(){
 return '<label>Filter by ingredient<select id="filter">'+options([['','All ingredients'],...data.items.map(x=>[x.id,x.name+(x.active?'':' (Inactive)')])],filter)+'</select></label>'+table(['Sequence','Business date','Ingredient','Movement','Quantity','Reason','Expiry','Supplier','Allocation sources'],data.history.filter(x=>!filter||x.ingredient===filter).map(x=>[html(x.sequence),html(x.date),html(names(x.ingredient).name),html(x.action+(x.action!==x.direction?' / '+x.direction:'')+(x.original?' for '+x.original:'')+(x.replacement?' linked '+x.replacement:'')),format(x.quantity)+' '+html(names(x.ingredient).unit),html(x.reason),html(x.expiry),html(data.suppliers.find(s=>s.id===x.supplier)?.name),(x.allocations||[]).map(l=>html(l.source)+' · '+format(l.quantity)).join('<br>')]))
}
function analytics(){
 const start=date(data.date,1-days)
 const records=data.history.filter(x=>x.date>=start&&x.date<=data.date&&x.action==='WASTE')
 const breakdown=new Map()
 for(const x of records){
 const item=names(x.ingredient),k=x.ingredient+x.reason
 const row=breakdown.get(k)||[html(item.name),html(x.reason),0,0n,item.unit]
 row[2]++;row[3]+=cents(x.quantity);breakdown.set(k,row)
 }
 const totals=field=>{
 const groups=new Map()
 for(const x of records){
 const i=names(x.ingredient),label=field==='Ingredient'?i.name:x.reason
 const key=JSON.stringify([label,i.unit]),row=groups.get(key)||[label,i.unit,0,0n]
 row[2]++;row[3]+=cents(x.quantity);groups.set(key,row)
 }
 return '<h2>Waste by '+field.toLowerCase()+'</h2>'+table([field,'Unit','Count','Quantity'],[...groups.values()].map(([label,unit,n,q])=>[html(label),html(unit),n,money(q)]))
 }
 const parts=selected.map((id,index)=>{
 const i=names(id),rows=[],sums=[0n,0n,0n,0n,0n]
 for(let d=0;d<days;d++){
 const day=date(start,d),v=data.daily.find(x=>x.ingredient===id&&x.date===day)
 const cells=['incoming','consumed','waste','adjustments','net'].map((k,j)=>{const n=cents(v?.[k]||'0.00');sums[j]+=n;return n})
 rows.push([day,...cells])
 }
 const hasMovement=rows.some(r=>r.slice(1,5).some(n=>n!==0n))
 const max=rows.reduce((n,r)=>r[1]>n||r[2]>n?(r[1]>r[2]?r[1]:r[2]):n,1n)
 const lines=[1,2].map(j=>mode!==['','consumed','received'][j]?'<polyline class="series'+j+'" points="'+rows.map((r,n)=>n*600/(days-1)+','+(116-Number(r[j]*110n/max))).join(' ')+'"/>':'').join('')
 const ticks=[0,Math.floor((days-1)/2),days-1].map(n=>'<text x="'+(n*600/(days-1))+'" y="145" text-anchor="'+(n===0?'start':n===days-1?'end':'middle')+'">'+rows[n][0]+'</text>').join('')
 return '<section class="trend"><h2>'+html(i.name)+' · '+html(i.unit)+'</h2>'+cards(['Incoming','Consumption','Waste','Adjustments','Net'].map((k,j)=>[k,money(sums[j])]))+(!hasMovement?'<p>No inventory movements during the selected period.</p>':'')+'<p>Quantity in '+html(i.unit)+' · Scale 0.00 to '+money(max)+' · Solid green: incoming · Dashed orange: consumption. Waste and adjustments appear in the totals and exact daily table.</p><svg viewBox="-4 0 608 152" role="img" aria-label="'+html(i.name)+' daily movement trend in '+html(i.unit)+' from '+start+' to '+data.date+'">'+lines+ticks+'</svg><details><summary>Exact daily values</summary>'+table(['Day','Incoming','Consumed','Waste','Adjustments','Net'],rows.map(([d,...n])=>[d,...n.map(money)]))+'</details></section>'

 }).join('')
 return '<div class="fields"><label>Period<select id="days">'+options([7,30,90].map(d=>[d,d+' days']),days)+'</select></label><label>Ingredients · up to four<select multiple id="ids">'+data.items.map(i=>'<option value="'+i.id+'" '+(selected.includes(i.id)?'selected':'')+'>'+html(i.name+(i.active?'':' (Inactive)'))+'</option>').join('')+'</select></label><label>Movement<select id="mode">'+options([['both','Both'],['received','Received'],['consumed','Consumed']],mode)+'</select></label></div><p>'+start+' through '+data.date+' · Current day partial. Gross movements include original activity. Adjustments include counts and reversals. Net includes both. Each chart uses its own unit and scale.</p>'+parts+'<h2>Waste breakdown · '+records.length+' transactions</h2>'+table(['Ingredient','Reason','Count','Quantity'],[...breakdown.values()].map(([a,b,c,q,u])=>[a,b,c,money(q)+' '+html(u)]))+totals('Ingredient')+totals('Reason')
}
function input(k,label,v='',optional=false){
 return '<label>'+label+'<input name="'+k+'" maxlength="200" value="'+html(v)+'" '+(optional?'':'required')+'></label>'
}
const pick=(k,label,rows,v)=>'<label>'+label+'<select name="'+k+'">'+options(rows,v)+'</select></label>'
const enabled=v=>pick('active','Availability',[['true','Active'],['false','Inactive']],String(v??true))
const authority=v=>pick('role','Role',['viewer','operator','admin'].map(k=>[k,k]),v)
const hidden=(k,v)=>'<input type="hidden" name="'+k+'" value="'+html(v)+'">'
const revise=(id,r=0)=>hidden('target',id)+hidden('revision',r)
const panel=(title,body)=>'<details><summary>'+html(title)+'</summary>'+body+'</details>'
const form=(kind,label,fields)=>'<form class="fields" data-ext="'+kind+'">'+fields+'<button>'+label+'</button></form>'
const reason=()=>input('reason','Reason or finding')
const evidence=()=>reason()+input('evidence','Evidence reference')
function editItems(){
 return manage()+'<h2>Edit ingredient details</h2><p>Units and ownership are fixed.</p>'+data.items.map(i=>panel(i.name+' · '+i.unit,form('edit','Save details',revise(i.id,data.revisions[i.id])+input('name','Ingredient',i.name)+input('category','Category',i.category)))).join('')
}
function directory(org=false){
 const label=org?'restaurant':'supplier'
 const fields=x=>form(label,x.name?'Save changes':'Create '+label,revise(org?x.site:x.id,x.revision)+input('name','Business name',x.name)+(org?input('zone','IANA timezone',x.zone??'UTC'):input('email','Contact email',x.contact_email,true)+input('phone','Phone',x.phone,true))+enabled(x.active))
 return '<h2>New '+label+'</h2>'+(org?'<p>New restaurants start empty with you as the first Admin. Timezone changes apply from commit. Existing business dates stay fixed.</p>':'')+fields({})+'<h2>Directory</h2>'+((org?data.org:data.contacts)||[]).map(x=>panel(x.name+' · '+(x.active?'Active':'Inactive'),fields(x))).join('')
}
function permissions(){
 return '<h2>Approve an invitation</h2><p>Delivery requires server clearance. Grant access only after confirmation. Verify the account ID before changing a role.</p>'+form('invite','Approve invitation',input('email','Invited email'))+(data.invitations||[]).map(x=>panel(x.address+' · '+(x.assigned?'Assigned':x.confirmed?'Confirmed':'Awaiting confirmation'),x.assigned?html(x.assigned):x.confirmed?form('assign','Grant membership',hidden('target',x.id)+authority('viewer')):'No access granted.')).join('')+'<h2>Restaurant permissions</h2>'+data.people.map(m=>panel(m.authority+' · '+(m.active?'Active':'Revoked')+' · '+m.actor,m.locked?'Protected membership':form('member','Save membership',revise(m.actor,m.revision)+authority(m.authority)+enabled(m.active)))).join('')
}
function counts(){
 return '<h2>Physical stock counts</h2><p>For a loss, select one tracked source covering the difference. Gains remain untracked and unavailable for consumption. Review the difference before confirming.</p>'+data.items.filter(x=>x.active&&!x.held).map(i=>panel(i.name+' · '+format(i.balance)+' '+i.unit,form('count','Review count',hidden('target',i.id)+hidden('expected',i.balance)+input('counted','Physical quantity')+pick('source','Source for a loss',[['','No loss'],...data.lots.filter(l=>l.ingredient===i.id&&l.receipt&&cents(l.remaining)>0n).map(l=>[l.id,l.remaining+' · '+l.id])])+reason()+replacement(i.id,'count')))).join('')
}
function corrections(){
 return '<h2>Reverse a transaction</h2><p>Full reversal only. Check the original source and downstream activity first. For a replacement, select the reversal when entering the corrected movement or count.</p>'+data.history.filter(x=>['LIVE','COUNT'].includes(x.origin)).map(x=>panel('#'+x.sequence+' · '+names(x.ingredient).name+' · '+x.action+' · '+x.direction+' '+x.quantity+' · '+x.date,html(x.id)+((data.journal||[]).some(j=>j.undo===x.id)?' · Reversed':form('reverse','Review reversal',hidden('target',x.id)+reason())))).join('')
}
function replacement(id,kind){
 if(data.role!=='admin')return ''
 const rows=(data.journal||[]).filter(j=>j.undo&&j.detail.item===id&&!data.history.some(t=>t.replacement===j.id)).flatMap(j=>{
 const old=data.history.find(t=>t.id===j.undo)
 return old&&old.action===({count:'COUNT',receiving:'INCOMING',waste:'WASTE',fifo:'CONSUMPTION',fefo:'CONSUMPTION'})[kind]?[[j.id,'Replace #'+old.sequence]]:[]
 })
 return rows.length?pick('replacement','Link to correction',[['','Independent entry'],...rows]):''
}
function holds(){
 return '<h2>Place an inventory hold</h2>'+form('hold','Place hold',pick('target','Ingredient',data.items.filter(x=>x.active).map(x=>[x.id,x.name]))+evidence())+inventory()+'<h2>Investigations</h2>'+(data.cases||[]).map(h=>panel(names(h.ingredient).name+' · '+h.reason+' · '+(h.released?'Released':'Open'),'<p>'+html(h.evidence)+' · '+html(h.created)+'</p>'+(data.journal||[]).filter(j=>j.entity===h.id).map(j=>'<p>'+html([j.kind,j.detail.reason,j.detail.evidence,j.actor,j.stamp].join(' · '))+'</p>').join('')+(h.released?html(h.release_evidence):['note','releasehold'].map(k=>form(k,k==='note'?'Record note':'Review release',hidden('target',h.id)+evidence())).join('')))).join('')
}
function auditTrail(){
 return '<h2>Management history</h2>'+((data.journal||[]).length?'':'<p>No management activity recorded.</p><p>Authorized ingredient, supplier, membership, count, correction and hold operations will appear here with their request and approval evidence.</p>')+(data.journal||[]).map(j=>panel(j.kind+' · '+j.stamp+' · '+j.entity,'<p>'+html('Request '+j.id+' · Approved by '+j.actor)+'</p><pre>'+html(JSON.stringify({before:j.prior,decision:j.detail,transaction:j.tx,original:j.undo},null,2))+'</pre>')).join('')
}
async function submitExtension(kind,fields){
 const body={...Object.fromEntries(fields),request_id:crypto.randomUUID()}
 if(!body.replacement)delete body.replacement
 for(const k of ['source','target'])if(body[k]==='')body[k]=null
 if('revision' in body)body.revision=Number(body.revision)
 if('active' in body)body.active=body.active==='true'
 const v=JSON.parse(intent(kind,body))
 const diff=kind==='count'?'Difference '+money(cents(v.counted)-cents(v.expected))+' '+names(v.target).unit+'\n':''
 if(!confirm('Confirm '+kind+' at '+sites.find(x=>x.site===site).name+'?\n'+diff+Object.entries(v).filter(([k])=>!['action','policy'].includes(k)).map(([k,x])=>k+' = '+(x??'None')).join('\n')))return
 return send({op:'submit',site,kind,body})
}

function render(){
 const tabs={Overview:overview,Batches:batches,History:history,Analytics:analytics,Recovery:recovery}
 if(data.role!=='viewer')tabs.Movements=movement
 if(data.role==='admin')Object.assign(tabs,{Ingredients:editItems,Suppliers:()=>directory(),Users:permissions,Counts:counts,Corrections:corrections,Holds:holds,Audit:auditTrail})
 if(data.org)tabs.Restaurants=()=>directory(true)
 if(!Object.hasOwn(tabs,page))page='Overview'
 session.innerHTML=btn('Switch restaurant','switch')+btn('Sign out','logout')
 app.innerHTML='<div class="head"><div><small>'+html(data.role)+' · '+html(data.zone)+' · '+html(data.date)+'</small><h1>'+html(sites.find(x=>x.site===site).name)+'</h1></div>'+btn('Refresh','refresh')+'</div><nav>'+Object.keys(tabs).map(t=>btn(t,'page:'+t,page===t?'active':'')).join('')+'</nav><section>'+tabs[page]()+'</section>'
 if(!data.writable)app.querySelectorAll('form button').forEach(x=>x.disabled=true)
}
async function act(fn){
 if(busy)return
 busy=true;app.inert=true
 const g=epoch
 await safe(fn)
 if(g===epoch||!auth||!site){busy=false;app.inert=false}
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action)return
 const [op,id]=action.split(':')
 if(op==='logout'){
 const token=auth?.access_token;reset();app.inert=false
 if(token)post('/auth/v1/logout?scope=local',{},token).catch(()=>{if(!auth)notice('Local session cleared. Server logout could not be verified.')})
 return
 }
 if(op==='switch'){choose();busy=false;app.inert=false;return}
 act(async()=>{
 notice('')
 if(op==='site'){site=id;return load()}
 if(op==='reset')return resetThreshold(id)
 if(op==='refresh')return load()
 if(op==='page'){page=id;return render()}
 if(['deactivate','reactivate'].includes(op))return send({op:'submit',site,kind:op,body:{ingredient_id:id,request_id:crypto.randomUUID()}})
 const x=pending().find(v=>v.b?.body.request_id===id)
 if(x&&(op==='verify'||op==='recover'&&x.verified))return send(x.b,op)
 })
})
app.onchange=e=>safe(async()=>{
 const t=e.target
 if(t.id==='show-inactive')showInactive=t.checked
 else if(t.id==='kind')operation=t.value
 else if(t.id==='item')item=t.value
 else if(t.id==='filter')filter=t.value
 else if(t.id==='days')days=Number(t.value)
 else if(t.id==='mode')mode=t.value
 else if(t.id==='ids'){
 const ids=[...t.selectedOptions].map(o=>o.value)
 if(ids.length>4){render();throw new Feedback('Choose at most four ingredients.')}
 selected=ids
 }else return
 render()
})
app.onsubmit=e=>{
 e.preventDefault()
 const f=e.target,fields=new FormData(f)
 act(async()=>{
 if(f.dataset.ext)return submitExtension(f.dataset.ext,fields)
 if(f.id==='login')return login(fields)
 const kind=f.id==='movement'?operation:f.id==='create'?'create':'threshold'
 const body={request_id:crypto.randomUUID()}
 if(kind==='create')Object.assign(body,Object.fromEntries(fields))
 else{
 Object.assign(body,{ingredient_id:f.dataset.item||item,quantity:fields.get('quantity')})
 if(kind==='receiving')Object.assign(body,{supplier_id:fields.get('supplier')||null,expires_on:fields.get('expiry')||null})
 if(['waste','fifo'].includes(kind)){
 const parts=[...fields].filter(([k,v])=>k.startsWith('q-')&&v).map(([k,quantity])=>({source_id:k.slice(2),quantity,...(kind==='fifo'?{evidence_reference:fields.get('e-'+k.slice(2))}:{})}))
 if(kind==='waste')Object.assign(body,{selections:parts,waste_reason:fields.get('reason')})
 else body.confirmations=parts
 }
 }
 if(fields.get('replacement')){body.replacement=fields.get('replacement');if(!confirm('Record this linked replacement?'))return}
 await send({op:'submit',site,kind,body})
 })
}
try{
 const config=await (await fetch('./erp-x1/erp-config.json',{cache:'no-store',redirect:'error'})).json()
 if(config.enabled!==true||config.ref!==ref||location.origin!=='https://gateway-restaurant-erp.pages.dev'||location.pathname!=='/'||config.siteOrigin!==location.origin||config.release!=='RC2'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key))throw Error()
 key=config.key;reset();linkForm()
}catch{notice('Release configuration unavailable. Access disabled.')}


function expirations(){
 const entries=data.history.filter(x=>x.action==='INCOMING')
 const label=d=>!d?'Unknown':d<data.date?'Expired':d===data.date?'Today':d<=date(data.date,7)?'Upcoming':'Later'
 return '<h2>Original receipts</h2><p>Recorded receipt quantities include historical and depleted stock. This table does not infer remaining stock.</p>'+cards(['Expired','Today','Upcoming','Later','Unknown'].map(t=>[t,entries.filter(x=>label(x.expiry)===t).length]))+table(['Receipt','Ingredient','Original quantity','Received','Expiration','Category'],entries.map(x=>[html(x.id),html(names(x.ingredient).name),format(x.quantity)+' '+html(names(x.ingredient).unit),html(x.date),html(x.expiry||'—'),tag(label(x.expiry))]))
}
function resetThreshold(id){
 const i=names(id)
 const template=new Map([['Beef/lb','5.00'],['Chicken/lb','10.00'],['Salmon/lb','4.00'],['Milk/pt','3.00'],['Cooking Oil/fl oz','16.00'],['Eggs/each','20.00']])
 return send({op:'submit',kind:'threshold',site,body:{ingredient_id:id,request_id:crypto.randomUUID(),quantity:template.get(i.name+'/'+i.unit)??null}})
}

async function linkForm(){
 if(!location.hash&&!location.search)return
 const fragment=new URLSearchParams(location.hash.slice(1)),keys=[...fragment.keys()]
 const query=location.search
 window.history.replaceState(null,'',location.pathname)
 const kind=fragment.get('type'),hash=fragment.get('token_hash'),access=fragment.get('access_token')
 const allowed=['type','access_token','expires_at','expires_in','refresh_token','token_type','sb']
 const otp=hash&&/^[A-Za-z0-9_-]{32,160}$/.test(hash)&&keys.sort().join(',')==='token_hash,type'
 const standard=access&&/^[\w-]+\.[\w-]+\.[\w-]+$/.test(access)&&access.length<6000&&fragment.get('token_type')?.toLowerCase()==='bearer'&&(!fragment.has('sb')||fragment.get('sb')==='')&&keys.every(k=>allowed.includes(k))
 if(fragment.has('error')||fragment.has('error_code')){
 notice('The authentication service rejected this link. It may have expired or already been used.');return
 }
 if(query||!['invite','recovery'].includes(kind)||new Set(keys).size!==keys.length||!(otp||standard)){
 notice('This link is invalid. Request a fresh link from your administrator.');return
 }
 // Resolve the authenticated identity before showing a password field.
 // Browser username autofill must never choose the recipient of a password update.
 notice('Checking the account for this link…')
 app.innerHTML=''
 let token
 const discard=async()=>{
 const previous=token
 token=null
 if(previous)await post('/auth/v1/logout?scope=local',{},previous).catch(()=>{})
 }
 try{
 token=otp?(await post('/auth/v1/verify',{type:kind,token_hash:hash})).access_token:access
 if(!token)throw Error()
 const headers={apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'}
 const who=await fetch(root+'/auth/v1/user',{headers,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!who.ok)throw Error()
 const identity=await who.json()
 if(!identity.id||typeof identity.email!=='string'||!identity.email.includes('@'))throw Error()
 notice('')
 app.innerHTML='<section class="login"><h1>'+(kind==='invite'?'Accept invitation':'Reset password')+'</h1><p>Verified account</p><strong id="verified-account"></strong><form id="newpassword" autocomplete="off"><label><input type="checkbox" required name="confirm"> I recognize this exact address and requested this link.</label><label>New password<input name="password" type="password" autocomplete="new-password" minlength="12" required></label><button>Set password</button><button type="button" id="cancel-link">Cancel</button></form><p>If the address is wrong, cancel. Restaurant access requires administrator approval.</p></section>'
 $('#verified-account').textContent=identity.email
 $('#cancel-link').onclick=()=>act(async()=>{reset();await discard();notice('Password setup cancelled.')})
 $('#newpassword').onsubmit=e=>{
 e.stopPropagation();e.preventDefault()
 const fields=new FormData(e.target)
 if(!token||!fields.has('confirm'))return
 act(async()=>{
 let updated=false
 try{
 const r=await fetch(root+'/auth/v1/user',{method:'PUT',headers,body:JSON.stringify({password:fields.get('password')}),redirect:'error',signal:AbortSignal.timeout(15000)})
 if(!r.ok){
 if(r.status===422){notice('Password rejected. Choose a different, unique password that meets the requirements.');return}
 throw Error()
 }
 const result=await r.json()
 if(result.id!==identity.id||result.email!==identity.email)throw Error()
 updated=true
 }catch{
 reset();notice('Password update could not be confirmed. Try signing in with the exact invited address before requesting another link.')
 await discard()
 return
 }
 if(updated){
 reset()
 const loginEmail=$('#login [name=email]')
 loginEmail.value=identity.email
 loginEmail.readOnly=true
 await discard()
 notice('Password updated. Sign in with the verified address shown. Reload to use a different account.')
 }
 })
 }
 }catch{
 reset();notice('This link could not be verified. No password was submitted.')
 await discard()
 }
}

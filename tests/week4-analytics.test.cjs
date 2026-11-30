"use strict";
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const analytics=require('../week4-analytics.js');
const reference=new Date('2026-11-17T12:00:00Z');
const waste=(id,reason='spoiled',name='Potato',unit='lb',created='2026-11-17T01:00:00Z')=>({ledger_sequence:String(id),transaction_type:'WASTE',waste_reason:reason,ingredient_name:name,unit_code:unit,created_at:created});
function harness(fetcher=()=>{throw Error('Unexpected network');}) {
  const nodes=new Map();
  function node(){return {textContent:'',children:[],get lastElementChild(){return this.children.at(-1);},get firstElementChild(){return this.children[0];},appendChild(item){this.children.push(item);},value:'',disabled:false,append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;this.textContent='';},setAttribute(){},reset(){},focus(){},classList:{add(){}}};}
  const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
  const context={window:{restaurantAnalytics:analytics,restaurantWeek2Config:{liveEnabled:true,projectUrl:'https://test.supabase.co',publishableKey:'sb_publishable_test'}},document:{getElementById:get,createElement:node},URL,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:fetcher,console};
  context.localStorage={getItem:()=>context.savedThresholds};
  let source=fs.readFileSync('week2.js','utf8');
  const marker='  element("sign-in").addEventListener';
  source=source.slice(0,source.indexOf(marker))+`globalThis.api={stockAlert,readView,load,loadExpirations,clearBusinessData,clearSession,renderAnalytics,
    seed(){accessToken='token';expiresAt=Date.now()+60000;restaurantSelected=true;appState='DASHBOARD';},
    expire(){expiresAt=0;checkSessionExpiry();}, stock(items){renderStockAlerts(items);}, saved(source){thresholdUserId="00000000-0000-4000-8000-000000000001";globalThis.savedThresholds=source;loadThresholdSettings();}, generation(){return readGeneration;}};})();`;
  vm.runInNewContext(source,context);
  context.api.seed();return {api:context.api,get};
}
test('empty populations and unavailable are distinct',()=>{
 const a=analytics.calculate([],[],reference);assert.equal(a.waste,0);assert.equal(a.expiration['Unknown Date'],0);
 const b=analytics.calculate(null,null,reference);assert.equal(b.waste,null);assert.equal(b.expiration,null);
});
test('waste counts reconcile; reasons, missing reasons, inactive history and incompatible units',()=>{
 const a=analytics.calculate([waste(1),waste(2,'damaged','Inactive Chicken','each'),waste(3,null),waste(4,'other','Potato','pt')],[],reference);
 assert.equal(a.waste,4);assert.equal(a.reasons.reduce((n,r)=>n+r[1],0),4);assert.equal(a.ingredients.reduce((n,r)=>n+r[1],0),4);assert.ok(a.reasons.some(r=>r[0]==='Unspecified'));
});
test('UTC 30-day boundaries exclude future days, old records and non-waste',()=>{
 const a=analytics.calculate([waste(1,'other','A','lb','2026-10-19T00:00:00Z'),waste(2,'other','A','lb','2026-10-18T23:59:59Z'),waste(3,'other','A','lb','2026-11-18T00:00:00Z'),{ledger_sequence:'4',transaction_type:'INCOMING'}],[],reference);assert.equal(a.waste,1);
});
test('expiration yesterday, today, horizon, later, null and invalid reconcile',()=>{
 const rows=['2026-11-16','2026-11-17','2026-11-24','2026-11-25',null,'2026-02-30'].map((expires_on,i)=>({receipt_id:String(i+1),expires_on}));
 const a=analytics.calculate([],rows,reference);assert.deepEqual(a.expiration,{'Expired':1,'Expiring Soon':2,'Later':1,'Unknown Date':2});assert.equal(Object.values(a.expiration).reduce((a,b)=>a+b),rows.length);
});
test('duplicates, missing timestamps and invalid reasons fail closed',()=>{
 assert.throws(()=>analytics.calculate([waste(1),waste(1)],[],reference));assert.throws(()=>analytics.calculate([waste(1,'invented')],[],reference));assert.throws(()=>analytics.calculate([{...waste(1),created_at:null}],[],reference));assert.throws(()=>analytics.calculate([],[{receipt_id:'1'},{receipt_id:'1'}],reference));
});
test('existing exact low-stock calculation: zero, equal, below, missing, invalid and unit mismatch',()=>{
 const {api}=harness();const item={current_balance:'0',unit_code:'each'};
 for(const amount of ['0','5','4'])assert.equal(api.stockAlert({...item,current_balance:amount},{unit:'each',quantity:'5'}).status,'Low Stock');
 assert.equal(api.stockAlert(item,null).status,'Not Configured');assert.equal(api.stockAlert(item,{unit:'each',quantity:'invalid'}).status,'Not Configured');assert.equal(api.stockAlert(item,{unit:'lb',quantity:'5'}).status,'Not Configured');assert.equal(api.stockAlert({...item,current_balance:'0.5'},null).status,'Unavailable');
});
test('active KPI counts only active-view population, including empty snapshot',()=>{
 const {api,get}=harness();api.stock([]);assert.equal(get('analytics-active').textContent,'0');
 api.stock([{ingredient_id:'active-1',ingredient_name:'Custom',unit_code:'each',current_balance:'0'}]);assert.equal(get('analytics-active').textContent,'1');assert.equal(get('analytics-low').textContent,'0');
 // Inactive exclusion is the inspected SQL view WHERE i.is_active, not a client field.
 assert.match(fs.readFileSync('database/migrations/004_read_only_api.sql','utf8'),/WHERE i.is_active/);
});
function response(rows,range,status=200){return {ok:status===200,status,headers:{get:key=>key==='content-type'?'application/json':range},text:async()=>JSON.stringify(rows)};}
test('multiple exact pages are collected',async()=>{
 let calls=0;const {api}=harness(async()=>++calls===1?response([{id:1}],'0-0/2'):response([{id:2}],'1-1/2'));
 const rows=await api.readView('inventory_history','*','ledger_sequence.asc',new AbortController().signal,api.generation());assert.equal(rows.length,2);assert.equal(calls,2);
});
test('partial, changing totals, unauthorized and missing ranges reject',async()=>{
 for(const second of [response([],'*/2',500),response([{id:2}],'1-1/3'),response([],'*/2',401),response([{id:2}],'')]){
 let calls=0;const {api}=harness(async()=>++calls===1?response([{id:1}],'0-0/2'):second);
 await assert.rejects(api.readView('inventory_history','*','ledger_sequence.asc',new AbortController().signal,api.generation()));}
});
test('logout and context exit during inventory loading cannot restore analytics',async()=>{
 for(const exit of ['clearSession','clearBusinessData']){
 let release;const wait=new Promise(resolve=>release=resolve);const {api,get}=harness(async()=>{await wait;return response([],'*/0');});
 const pending=api.load();api[exit]();release();await pending;assert.match(get('analytics-active').textContent,/Unavailable/);assert.match(get('analytics-waste').textContent,/Unavailable/);
 }
});
test('logout and context exit during receipt loading discard delayed data',async()=>{
 for(const exit of ['clearSession','clearBusinessData']){
 let release;const wait=new Promise(resolve=>release=resolve);const {api,get}=harness(async()=>{await wait;return {status:200,headers:{get:()=> 'application/json'},text:async()=>JSON.stringify({ok:true,outcome:'READ',result:{total:'0',rows:[]}})};});
 const pending=api.loadExpirations();api[exit]();release();await pending;assert.match(get('analytics-receipts').textContent,/Unavailable/);
 }
});
test('receipt read failure is an error, never a zero',async()=>{
 const {api,get}=harness(async()=>({status:403}));await api.loadExpirations();assert.match(get('analytics-receipts').textContent,/^Error/);
});
test('receipt API collects 501 records and rejects a failed second page',async()=>{
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
 const rows=Array.from({length:501},(_,n)=>({receipt_id:id(n+1),ingredient_id:id(999),ingredient_name:'Demo',ledger_sequence:String(n+1),original_quantity:'1',unit_code:'each',transaction_date:'2026-11-01',expires_on:null}));
 for (const fail of [false,true]) {
  let calls=0;const {api,get}=harness(async()=>{calls++;if(calls===2&&fail)return {status:500};return response({ok:true,outcome:'READ',result:{total:'501',rows:rows.slice((calls-1)*500,calls*500)}},'');});
  await api.loadExpirations();assert.equal(calls,2);if(fail)assert.match(get('analytics-receipts').textContent,/^Error/);else assert.equal(get('analytics-receipts').textContent,'0');
  if(!fail)assert.ok(get('analytics-expiration').children.length>0);
 }
});
test('full stock/history render succeeds without any mutation request',async()=>{
 const methods=[];const {api,get}=harness(async(url,options)=>{methods.push(options.method);return String(url).includes('inventory_balances')?response([{ingredient_id:'demo-id',ingredient_name:'Beef',category:'Meat',unit_code:'lb',current_balance:'5'}],'0-0/1'):response([],'*/0');});
 await api.load();assert.equal(get('analytics-active').textContent,'1');assert.equal(get('analytics-low').textContent,'1');assert.equal(get('analytics-waste').textContent,'0');assert.deepEqual(methods,['GET','GET']);
});
test('saved threshold overrides defaults, explicit null disables, malformed storage falls back',()=>{
 const {api,get}=harness();const item={ingredient_id:'00000000-0000-4000-8000-000000000002',ingredient_name:'Beef',unit_code:'lb',current_balance:'5'};
 const saved=value=>JSON.stringify({version:1,entries:[{ingredient_id:item.ingredient_id,unit_code:'lb',value}]});
 api.stock([item]);assert.equal(get('analytics-low').textContent,'1');
 api.saved(saved('4'));api.stock([item]);assert.equal(get('analytics-low').textContent,'0');
 api.saved(saved(null));api.stock([item]);assert.equal(get('analytics-low').textContent,'0');assert.match(get('analytics-stock-detail').textContent,/Not Configured: 1/);
 api.saved(saved('invalid'));api.stock([item]);assert.equal(get('analytics-low').textContent,'1');assert.match(get('analytics-stock-detail').textContent,/invalid/);
});
test('duplicate stock IDs and ledger sequences invalidate full-load totals',async()=>{
 const ingredient={ingredient_id:'duplicate',ingredient_name:'Beef',category:'Meat',unit_code:'lb',current_balance:'5'};
 for(const duplicateStock of [true,false]){
 const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response(duplicateStock?[ingredient,ingredient]:[ingredient],duplicateStock?'0-1/2':'0-0/1'):response(duplicateStock?[]:[{...waste(1),quantity:'1',transaction_date:'2026-11-17'},{...waste(1),quantity:'1',transaction_date:'2026-11-17'}],duplicateStock?'*/0':'0-1/2'));
 await api.load();assert.match(get('analytics-active').textContent,/^Error/);assert.match(get('analytics-waste').textContent,/^Error/);}
});
test('UTC offset timestamps and leap/month boundaries use calendar dates',()=>{
 const a=analytics.calculate([waste(1,'other','A','lb','2026-10-18T23:30:00-02:00'),waste(2,'other','A','lb','2026-11-18T00:30:00+02:00')],[],reference);assert.equal(a.waste,2);
 const b=analytics.calculate([],[],new Date('2028-03-01T00:00:00Z'));assert.equal(b.start,'2028-02-01');assert.equal(b.horizon,'2028-03-08');
});
test('old session responses cannot overwrite a newly selected demo context',async()=>{
 for(const method of ['load','loadExpirations']){
 let release;const waiting=new Promise(resolve=>release=resolve);const {api,get}=harness(async()=>{await waiting;return method==='load'?response([],'*/0'):response({ok:true,outcome:'READ',result:{total:'0',rows:[]}},'');});
 const old=api[method]();api.clearSession();api.seed();api.stock([{ingredient_id:'new',ingredient_name:'New',unit_code:'each',current_balance:'0'}]);release();await old;
 assert.equal(get('analytics-active').textContent,'1');assert.match(get('analytics-receipts').textContent,/Unavailable/);assert.match(get('analytics-waste').textContent,/^Unavailable/);}
});
test('concurrent shared refresh keeps each source loading until its own completion',async()=>{
 for(const first of ['stock','receipts']){
  let stockRelease,receiptRelease,calls=0;
  const stockWait=new Promise(r=>stockRelease=r),receiptWait=new Promise(r=>receiptRelease=r);
  const {api,get}=harness(async url=>{calls++;if(String(url).includes('/functions/')){await receiptWait;return response({ok:true,outcome:'READ',result:{total:'0',rows:[]}},'');}await stockWait;return response([],'*/0');});
  const stock=api.load(),receipts=api.loadExpirations();
  assert.equal(api.load(),stock);assert.equal(api.loadExpirations(),receipts);assert.equal(calls,3);
  for(const id of ['active','waste','receipts','reasons','expiration'])assert.match(get('analytics-'+id).textContent,/^Loading/);
  if(first==='stock'){stockRelease();await stock;assert.equal(get('analytics-active').textContent,'0');assert.match(get('analytics-receipts').textContent,/^Loading/);receiptRelease();await receipts;}
  else {receiptRelease();await receipts;assert.equal(get('analytics-receipts').textContent,'0');assert.match(get('analytics-active').textContent,/^Loading/);stockRelease();await stock;}
  assert.equal(get('analytics-waste').textContent,'0');assert.equal(get('analytics-receipts').textContent,'0');assert.match(get('analytics-reasons').textContent,/No records/);
 }
});
test('failed refresh clears successful totals and retains explicitly historical success time',async()=>{
 let fail=false;const {api,get}=harness(async url=>{if(fail)return response([],'',500);return String(url).includes('/functions/')?response({ok:true,outcome:'READ',result:{total:'0',rows:[]}},''):response([],'*/0');});
 await Promise.all([api.load(),api.loadExpirations()]);const period=get('analytics-period').textContent;assert.match(period,/Last successful refresh/);
 fail=true;await Promise.all([api.load(),api.loadExpirations()]);
 for(const id of ['active','low','waste','receipts','reasons','ingredients','expiration'])assert.match(get('analytics-'+id).textContent,/^Error/);
 assert.equal(get('analytics-period').textContent,period);
});
test('successful legacy history makes unsupported waste unavailable while stock stays successful',async()=>{
 const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([],'*/0'):response([{ledger_sequence:'1',transaction_type:'INCOMING',ingredient_name:'A',quantity:'1',unit_code:'lb',transaction_date:'2026-11-20'}],'0-0/1'));
 await api.load();assert.equal(get('analytics-active').textContent,'0');assert.match(get('analytics-waste').textContent,/^Unavailable/);assert.doesNotMatch(get('analytics-waste').textContent,/Error|Loading/);
});
test('analytics CSS hooks are bound and original workflow elements remain',()=>{
 const html=fs.readFileSync('week2.html','utf8');assert.match(html,/<section id="analytics-section"/);
 for(const id of ['active','low','waste','receipts'])assert.match(html,new RegExp('id="analytics-'+id+'" class="analytics-value"'));
 for(const id of ['sign-in','select-restaurant','dashboard-screen','sign-out','add-ingredient','receive-stock','consume-stock','record-waste','reactivate-ingredient','history-section'])assert.ok(html.includes('id="'+id+'"'));
});
test('session expiry clears visible analytics and rejects in-flight responses',async()=>{
 let release;const wait=new Promise(r=>release=r);const {api,get}=harness(async()=>{await wait;return response([],'*/0');});
 api.stock([]);assert.equal(get('analytics-active').textContent,'0');const pending=api.load();api.expire();
 assert.equal(get('dashboard-screen').hidden,true);assert.match(get('analytics-active').textContent,/Unavailable/);
 release();await pending;assert.match(get('analytics-waste').textContent,/Unavailable/);assert.match(get('analytics-receipts').textContent,/Unavailable/);
});
test('phase4 duplicate records across stock/history pages reject complete totals',async()=>{
 const item={ingredient_id:'duplicate',ingredient_name:'Beef',category:'Meat',unit_code:'lb',current_balance:'5'};
 for(const source of ['stock','history']){
 let pages=0;const {api,get}=harness(async url=>{
 const stock=String(url).includes('inventory_balances');if((source==='stock')!==stock)return response([],'*/0');
 pages++;const record=stock?item:{...waste(1),quantity:'1',transaction_date:'2026-11-17'};return response([record],pages===1?'0-0/2':'1-1/2');});
 await api.load();assert.equal(pages,2);assert.match(get('analytics-active').textContent,/^Error/);assert.match(get('analytics-waste').textContent,/^Error/);}
});
test('phase4 malformed pages and missing required fields never become zero totals',async()=>{
 for(const bad of [response([],'0-0/1'),response([{ingredient_id:'one'}],'0-0/1'),{ok:true,status:200,headers:{get:()=> 'text/html'},text:async()=>'<html>'}]){
 const {api,get}=harness(async url=>String(url).includes('inventory_balances')?bad:response([],'*/0'));await api.load();assert.match(get('analytics-active').textContent,/^Error/);}
});
test('phase4 receipt second-page duplicates and invalid dates fail closed',async()=>{
 const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
 const rows=Array.from({length:500},(_,i)=>({receipt_id:uuid(i+1),ingredient_id:uuid(999),ingredient_name:'Demo',ledger_sequence:String(i+1),original_quantity:'1',unit_code:'each',transaction_date:'2026-11-01',expires_on:null}));
 for(const mode of ['duplicate','empty','invalid-date','missing-field']){
 let calls=0;const {api,get}=harness(async()=>{calls++;let page=calls===1?rows:[{...rows[0],ledger_sequence:'501'}];
 if(mode==='empty'&&calls===2)page=[];
 if(mode==='invalid-date')page=[{...rows[0],expires_on:'2026-02-30'}];
 if(mode==='missing-field')page=[{...rows[0],expires_on:undefined}];
 return response({ok:true,outcome:'READ',result:{total:mode==='duplicate'||mode==='empty'?'501':'1',rows:page}},'');});
 await api.loadExpirations();assert.match(get('analytics-receipts').textContent,/^Error/);assert.match(get('analytics-expiration').textContent,/^Error/);}
});
test('phase4 network errors recover through explicit refresh using only read actions',async()=>{
 let fail=true;const calls=[];const {api,get}=harness(async(url,options)=>{calls.push({url:String(url),method:options.method,body:options.body});if(fail)throw Error('Synthetic network failure');return String(url).includes('/functions/')?response({ok:true,outcome:'READ',result:{total:'0',rows:[]}},''):response([],'*/0');});
 await Promise.all([api.load(),api.loadExpirations()]);assert.match(get('analytics-active').textContent,/^Error/);assert.match(get('analytics-receipts').textContent,/^Error/);
 fail=false;await Promise.all([api.load(),api.loadExpirations()]);assert.equal(get('analytics-active').textContent,'0');assert.equal(get('analytics-receipts').textContent,'0');
 for(const call of calls)if(call.method==='POST')assert.deepEqual(JSON.parse(call.body),{action:'list_receipt_expirations',offset:0});else assert.equal(call.method,'GET');
});
test('phase4 old requests finishing after newer successful reads cannot change their data or timestamps',async()=>{
 let release,old=true;const wait=new Promise(r=>release=r);const {api,get}=harness(async url=>{if(old)await wait;return String(url).includes('/functions/')?response({ok:true,outcome:'READ',result:{total:'0',rows:[]}},''):response([],'*/0');});
 const pending=[api.load(),api.loadExpirations()];api.clearSession();api.seed();old=false;
 await Promise.all([api.load(),api.loadExpirations()]);const snapshot=['active','waste','receipts','period'].map(id=>get('analytics-'+id).textContent);
 release();await Promise.all(pending);assert.deepEqual(['active','waste','receipts','period'].map(id=>get('analytics-'+id).textContent),snapshot);
});
test('phase4 protected receipt 401 clears session and all cached analytics',async()=>{
 const {api,get}=harness(async()=>({status:401}));api.stock([]);await api.loadExpirations();assert.equal(get('dashboard-screen').hidden,true);for(const id of ['active','low','waste','receipts','period'])assert.match(get('analytics-'+id).textContent,/Unavailable/);
});
test('phase4 existing Week3 auth/write handlers and backend sources match tracked baseline',()=>{
 const cp=require('node:child_process'),args=['-c','safe.directory=C:/Users/31246/Desktop/restaurant-erp'];
 // Pin the reviewed Week 4 release so later commits cannot redefine the baseline.
 const baseline='d9ca6cceb7786ae85ba6876fc719d71a6bbf691d';
 const head=file=>cp.execFileSync('git',[...args,'show',baseline+':'+file],{encoding:'utf8'}).replaceAll('\r\n','\n');
 const source=fs.readFileSync('week2.js','utf8').replaceAll('\r\n','\n'),marker='  function updateIngredientOptions()';
 assert.ok(source.includes(marker) && head('week2.js').includes(marker));
 assert.equal(source.slice(source.indexOf(marker)),head('week2.js').slice(head('week2.js').indexOf(marker)));
 for(const file of ['supabase/functions/inventory-write/handler.ts','supabase/functions/inventory-write/index.ts','supabase/config.toml','database/migrations/002_core_tables.sql','database/migrations/006_waste_tracking.sql','database/migrations/007_expiration_tracking.sql'])assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n'),head(file));
});

"use strict";
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const movement = require('../week5-movement-analytics.js');
const analytics = require('../week4-analytics.js');
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const record = (sequence, overrides = {}) => ({ ledger_sequence: String(sequence), ingredient_id: id(1), ingredient_name: 'History only',
  transaction_type: 'INCOMING', quantity: '1.10', unit_code: 'lb', transaction_date: '2026-11-25', created_at: '2026-11-25T01:00:00Z', waste_reason: null, ...overrides });
const calc = (rows, selected = [id(1)], unit = 'lb', days = 7, mode = 'both', day = '2026-11-25') => movement.calculate(movement.validate(rows), selected, unit, days, mode, day);
test('exact received 3.30, consumed 0.30; waste excluded', () => {
  const r = calc([record(1),record(2,{quantity:'2.20'}),record(3,{quantity:'0.30',transaction_type:'CONSUMPTION'}),record(4,{quantity:'0.40',transaction_type:'WASTE',waste_reason:'spoiled'})]);
  assert.equal(movement.format(r.series[0].total),'3.30');assert.equal(movement.format(r.series[1].total),'0.30');
});
test('repeated decimals and aggregate beyond Number safe integers remain exact', () => {
  assert.equal(calc(Array.from({length:100},(_,i)=>record(i+1,{quantity:'0.01'}))).series[0].total,100n);
  const rows=Array.from({length:10000},(_,i)=>record(i+1,{quantity:'9999999999.99'}));
  assert.equal(calc(rows).series[0].total,9999999999990000n);
});
for(const value of ['-1','+1','0','1.001','10000000000','1e2','NaN',1.10]) test('reject invalid quantity '+value,()=>assert.throws(()=>calc([record(1,{quantity:value})])));
test('fractional each, unknown and conflicting units rejected',()=>{
  assert.throws(()=>calc([record(1,{unit_code:'each'})]));assert.throws(()=>calc([record(1,{unit_code:'kg'})]));
  assert.throws(()=>calc([record(1),record(2,{unit_code:'pt'})]));
});
test('same UUID groups; differing labels use greatest sequence deterministically',()=>{
  const data=movement.validate([record(2,{ingredient_name:'Renamed'}),record(1)]);
  assert.equal(data.ingredients.length,1);assert.equal(data.ingredients[0].name,'Renamed');
  assert.equal(calc([record(1),record(2)]).series[0].total,220n);
});
test('distinct UUIDs with equal labels and history-only ingredients are retained',()=>{
  const rows=[record(1),record(2,{ingredient_id:id(2)})];assert.equal(movement.validate(rows).ingredients.length,2);
  assert.equal(calc(rows,[id(1),id(2)]).series.length,4);
});
test('legacy missing and mixed identities unavailable, malformed identity errors',()=>{
  assert.equal(movement.validate([record(1,{ingredient_id:undefined})]).state,'unavailable');
  assert.equal(movement.validate([record(1),record(2,{ingredient_id:null})]).state,'unavailable');
  assert.throws(()=>movement.validate([record(1,{ingredient_id:'bad'})]));
  assert.equal(movement.validate([record(1,{ingredient_id:id(1).toUpperCase()})]).ingredients[0].id,id(1));
});
test('empty history is empty without certifying contract',()=>{const d=movement.validate([]);assert.equal(d.state,'empty');assert.equal(d.contractVerified,false);});
test('duplicates rejected while equal-value separate records count',()=>{
  assert.throws(()=>calc([record(1),record(1)]));assert.equal(calc([record(1),record(2)]).series[0].total,220n);
});
for(const days of [7,30,90]) test(days+' exact calendar days and half-open boundaries',()=>{
  const empty=calc([record(1)],undefined,undefined,days);const start=empty.start;
  const r=calc([record(1,{transaction_date:start}),record(2),record(3,{transaction_date:'2026-11-26'}),record(4,{transaction_date:'2020-01-01'})],undefined,undefined,days);
  assert.equal(r.dates.length,days);assert.equal(r.series[0].total,220n);assert.equal(r.dates.at(-1),'2026-11-25');
});
test('leap dates, month/year rollover, invalid dates and backdating',()=>{
  assert.equal(movement.validDate('2028-02-29'),true);assert.equal(movement.validDate('2026-02-29'),false);
  assert.throws(()=>calc([record(1,{transaction_date:'2026-02-30'})]));
  const r=calc([record(1,{transaction_date:'2025-12-31',created_at:'2026-11-25T00:00:00Z'})],undefined,undefined,7,'both','2026-01-02');
  assert.equal(r.start,'2025-12-27');assert.equal(r.series[0].values[4],110n);
});
test('machine timezone changes do not shift business dates',()=>{
  const old=process.env.TZ;try{for(const tz of ['UTC','Asia/Shanghai','America/Los_Angeles']){process.env.TZ=tz;assert.equal(calc([record(1)]).series[0].values[6],110n);}}finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old;}
});
test('measure filters, incompatible selection, no selection and zero fill',()=>{
  for(const mode of ['received','consumed'])assert.equal(calc([record(1)],undefined,undefined,7,mode).series[0].measure,mode);
  assert.throws(()=>calc([record(1),record(2,{ingredient_id:id(2),unit_code:'pt'})],[id(1),id(2)]));
  assert.equal(calc([record(1)],[]).state,'selection');const r=calc([record(1,{transaction_date:'2020-01-01'})]);assert.equal(r.state,'empty');assert.ok(r.series[0].values.every(v=>v===0n));
});
test('all rows including excluded dates validate before aggregation',()=>{
  for(const patch of [{ledger_sequence:'0'},{transaction_type:'BAD'},{ingredient_name:' '},{waste_reason:'bad'},{transaction_date:'bad'}])assert.throws(()=>calc([record(1,patch)]));
  assert.throws(()=>calc([record(1,{transaction_date:'2020-01-01',quantity:'-1'})]));
});

// Mock DOM and injected fetch only: no browser, services, inventory writes or file edits.
function harness(fetcher, moduleAPI = movement) {
  const nodes=new Map(),listeners={};
  let failRender=false;
  function node(){return {children:[],textContent:'',value:'',disabled:false,selected:false,attributes:{},handlers:{},
    append(...items){this.children.push(...items);},appendChild(item){this.children.push(item);},replaceChildren(...items){this.children=items;this.textContent='';},
    setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,f){this.handlers[k]=f;},reset(){},focus(){},classList:{add(){}},
    get selectedOptions(){return this.children.filter(x=>x.selected);},get lastElementChild(){return this.children.at(-1);},get firstElementChild(){return this.children[0];}};}
  const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
  const context={window:{restaurantMovement:moduleAPI,restaurantAnalytics:analytics,restaurantWeek2Config:{liveEnabled:true,projectUrl:'https://test.supabase.co',publishableKey:'sb_publishable_test'},addEventListener:(name,f)=>listeners[name]=f},
    document:{getElementById:get,createElement:name=>{if(failRender&&name==='table')throw Error('Synthetic late rendering failure');return node();},createElementNS:node},URL,URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:fetcher,console};
  let source=fs.readFileSync('week2.js','utf8');source=source.slice(0,source.indexOf('  element("sign-in").addEventListener'))+`globalThis.api={load,loadExpirations,clearSession,clearBusinessData,renderMovement,seed(){accessToken='test';expiresAt=Date.now()+60000;restaurantSelected=true;appState='DASHBOARD';}, state(){return {movementState,movementSelection,movementUnit,movementTime};}};})();`;
  vm.runInNewContext(source,context);listeners.DOMContentLoaded();context.api.seed();return {api:context.api,get,context,failRendering(value){failRender=value;}};
}
const response=(rows,range='*/0',status=200)=>({ok:status===200,status,headers:{get:key=>key==='content-type'?'application/json':range},text:async()=>JSON.stringify(rows)});
const historyResponse=rows=>response(rows,rows.length?'0-'+(rows.length-1)+'/'+rows.length:'*/0');
test('extended history enables rendered exact series and legacy preserves Week4',async()=>{
  for(const legacy of [false,true]){const row=record(1,legacy?{ingredient_id:undefined}:{});const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([row]));await api.load();
    assert.equal(get('analytics-active').textContent,'0');assert.equal(get('analytics-waste').textContent,'0');assert.equal(api.state().movementState,legacy?'unavailable':'ready');
    assert.match(get('movement-status').textContent,legacy?/UUIDs/:/Ready/);if(!legacy)assert.ok(get('movement-details').children.length);
  }
});
test('empty read does not falsely certify schema',async()=>{const {api,get}=harness(async()=>response([]));await api.load();assert.match(get('movement-status').textContent,/cannot be determined/);assert.equal(get('movement-details').children.length,0);});
test('movement-only invalid UUID leaves Week4 metrics valid',async()=>{const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1,{ingredient_id:'bad'})]));await api.load();assert.equal(api.state().movementState,'error');assert.equal(get('analytics-waste').textContent,'0');});
test('failed or incomplete retrieval never shows partial totals',async()=>{
  for(const bad of [response([], '',500),response([record(1)],'0-0/2')]){let calls=0;const {api,get}=harness(async url=>{if(String(url).includes('inventory_balances'))return response([]);return ++calls===1?bad:response([],'',500);});await api.load();assert.equal(api.state().movementState,'error');assert.equal(get('movement-totals').children.length,0);}
});
test('refresh preserves UUID selection and updates label without duplicate requests',async()=>{
  let label='Before',calls=0;const {api,get}=harness(async url=>{calls++;return String(url).includes('inventory_balances')?response([]):historyResponse([record(1,{ingredient_name:label})]);});
  const first=api.load();assert.equal(api.load(),first);await first;assert.equal(calls,2);label='After';await api.load();assert.equal(calls,4);assert.equal(api.state().movementSelection[0],id(1));assert.match(get('movement-totals').children[0].textContent,/After/);
  get('movement-mode').value='consumed';get('movement-mode').handlers.change();assert.equal(calls,4);
});
test('session clearing and stale reads cannot restore data, selections or timestamps',async()=>{
  let release;const gate=new Promise(r=>release=r);const {api,get}=harness(async()=>{await gate;return response([]);});const pending=api.load();api.clearSession();release();await pending;
  assert.equal(api.state().movementSelection.length,0);assert.equal(api.state().movementTime,null);assert.match(get('movement-status').textContent,/Unavailable/);assert.equal(get('movement-chart').children.length,0);
});
test('receipt rejection clears movement alongside the existing session',async()=>{
  const {api}=harness(async url=>String(url).includes('/functions/')?response([],'',401):String(url).includes('inventory_balances')?response([]):historyResponse([record(1)]));await api.load();await api.loadExpirations();assert.equal(api.state().movementSelection.length,0);assert.equal(api.state().movementTime,null);
});
test('safe literal labels, native controls and receipt limitations',async()=>{
  const evil='<img src=x onerror=alert(1)>';const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1,{ingredient_name:evil})]));await api.load();assert.ok(get('movement-totals').children[0].textContent.includes(evil));
  const html=fs.readFileSync('week2.html','utf8');for(const name of ['unit','ingredients','days','mode'])assert.ok(html.includes('id="movement-'+name+'"'));
  assert.match(html,/partially or fully consumed/);assert.match(html,/Private restaurant-level isolation is not supported/);assert.doesNotMatch(html,/[\u4e00-\u9fff]/);
  const source=fs.readFileSync('week2.js','utf8');assert.doesNotMatch(source,/innerHTML/);assert.equal((source.match(/readView\("inventory_history"/g)||[]).length,1);
});
test('unit change and disappearing ingredients reconcile deterministically',async()=>{
  let rows=[record(1),record(2,{ingredient_id:id(2),unit_code:'pt'})];const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse(rows));
  await api.load();get('movement-unit').value='pt';get('movement-unit').handlers.change();assert.equal(api.state().movementSelection[0],id(2));
  rows=[record(1)];await api.load();assert.equal(api.state().movementUnit,'lb');assert.equal(api.state().movementSelection[0],id(1));
});
test('intentional empty selection persists across refresh',async()=>{
  const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1)]));await api.load();
  for(const option of get('movement-ingredients').children)option.selected=false;get('movement-ingredients').handlers.change();assert.match(get('movement-status').textContent,/Select one or more/);await api.load();assert.equal(api.state().movementSelection.length,0);
});
test('explicit four-ingredient display limit hides no silent partial result',async()=>{
  const rows=Array.from({length:5},(_,i)=>record(i+1,{ingredient_id:id(i+1)}));const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse(rows));await api.load();
  for(const option of get('movement-ingredients').children)option.selected=true;get('movement-ingredients').handlers.change();assert.match(get('movement-status').textContent,/up to four/);assert.equal(get('movement-chart').children.length,0);assert.equal(get('movement-totals').children.length,0);
});
test('old response after new successful session cannot replace records or timestamps',async()=>{
  let release,old=true;const gate=new Promise(r=>release=r);const {api,get}=harness(async url=>{const wasOld=old;if(wasOld)await gate;return String(url).includes('inventory_balances')?response([]):historyResponse([record(1,{ingredient_name:wasOld?'Old':'New'})]);});
  const pending=api.load();api.clearSession();api.seed();old=false;await api.load();const time=api.state().movementTime;release();await pending;assert.equal(api.state().movementTime,time);assert.match(get('movement-totals').children[0].textContent,/New/);
});
test('ninety-day rendered table and series preserve exact detail density',async()=>{
  const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1)]));await api.load();
  get('movement-days').value='90';get('movement-days').handlers.change();const table=get('movement-details').children[0];assert.equal(table.children[2].children.length,90);assert.equal(get('movement-chart').children.length,1);
});
test('existing authentication/write handler suffix is unchanged from current HEAD',()=>{
  const cp=require('node:child_process');const head=cp.execFileSync('git',['show','HEAD:week2.js'],{encoding:'utf8'}).replaceAll('\r\n','\n');
  const current=fs.readFileSync('week2.js','utf8').replaceAll('\r\n','\n');const marker='  function updateIngredientOptions()';
  assert.equal(current.slice(current.indexOf(marker)),head.slice(head.indexOf(marker)));
});
test('scope wording correctly distinguishes counts and movement quantities',()=>{
  const html=fs.readFileSync('week2.html','utf8');assert.match(html,/Waste and expiration charts show transaction or receipt counts/);
  assert.match(html,/received and consumed quantities in matching units/);assert.doesNotMatch(html,/Charts count transactions or receipt records, never combined quantities/);
});
test('readable duplicate names use collision-safe labels and UUID values/details',async()=>{
  // These UUIDs share all but the final digit: no shortened-prefix assumption is safe.
  const rows=[record(1,{ingredient_name:'Same'}),record(2,{ingredient_id:id(2),ingredient_name:'Same'}),record(3,{ingredient_id:id(3),ingredient_name:'Same (ingredient 1)'})];
  const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse(rows));await api.load();
  const options=get('movement-ingredients').children;assert.equal(new Set(options.map(o=>o.textContent)).size,3);
  assert.deepEqual(options.map(o=>o.value),[id(1),id(2),id(3)]);assert.ok(options.every(o=>!o.textContent.includes(o.value)));assert.equal(options[0].title,id(1));
  assert.ok(get('movement-identities').children[0].textContent.includes(id(1)));
});
test('filter and selection rendering preserve native option nodes and scroll position',async()=>{
  const {api,get}=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1),record(2,{ingredient_id:id(2)})]));await api.load();
  const options=[...get('movement-ingredients').children];get('movement-ingredients').scrollTop=32;
  options[1].selected=true;get('movement-ingredients').handlers.change();get('movement-days').value='30';get('movement-days').handlers.change();
  assert.equal(get('movement-ingredients').children[0],options[0]);assert.equal(get('movement-ingredients').children[1],options[1]);assert.equal(get('movement-ingredients').scrollTop,32);assert.equal(api.state().movementSelection.length,2);
});
test('missing or incomplete module disables movement while Week4 survives and recovers',async()=>{
  for(const moduleAPI of [null,{}]){
    const h=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1)]),moduleAPI);await h.api.load();
    assert.match(h.get('movement-status').textContent,/Unavailable.*module/);for(const name of ['unit','ingredients','days','mode'])assert.equal(h.get('movement-'+name).disabled,true);
    assert.equal(h.get('analytics-active').textContent,'0');assert.equal(h.get('analytics-waste').textContent,'0');
    h.context.window.restaurantMovement=movement;await h.api.load();assert.match(h.get('movement-status').textContent,/Ready/);
  }
});
test('late draw failure clears partial SVG, totals, period, details and identities then recovers',async()=>{
  const h=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1)]));await h.api.load();
  h.failRendering(true);await h.api.load();assert.match(h.get('movement-status').textContent,/Error.*rendering/);
  for(const name of ['chart','totals','details','identities'])assert.equal(h.get('movement-'+name).children.length,0);
  assert.equal(h.get('movement-period').textContent,'');assert.equal(h.api.state().movementTime,null);assert.equal(h.get('analytics-waste').textContent,'0');
  h.failRendering(false);await h.api.load();assert.match(h.get('movement-status').textContent,/Ready/);assert.ok(h.get('movement-totals').children.length);
  h.api.clearSession();assert.equal(h.get('movement-identities').children.length,0);assert.equal(h.get('movement-ingredients').children.length,0);
});
test('all-zero and equal-value series retain exact details without overlapping endpoint numbers',async()=>{
  for(const mode of ['consumed','both']){
    const h=harness(async url=>String(url).includes('inventory_balances')?response([]):historyResponse([record(1),record(2,{ingredient_id:id(2)})]));await h.api.load();
    h.get('movement-ingredients').children.forEach(o=>o.selected=true);h.get('movement-ingredients').handlers.change();h.get('movement-mode').value=mode;h.get('movement-mode').handlers.change();
    const svg=h.get('movement-chart').children[0];assert.ok(svg.children.every(n=>n.attributes.x!=='872'));
    const legends=h.get('movement-totals').children.map(n=>n.textContent);assert.equal(legends.length,mode==='both'?4:2);assert.ok(legends.some(t=>t.includes('●')));assert.ok(legends.some(t=>t.includes('■')));
    assert.ok(legends.every(t=>/0\.00|1\.10/.test(t)));assert.equal(h.get('movement-details').children[0].children[2].children.length,7);
  }
});
test('pinned Week4 preservation assertion rejects protected source and backend mutations',()=>{
  const cp=require('node:child_process'),baseline='d9ca6cceb7786ae85ba6876fc719d71a6bbf691d';
  const head=file=>cp.execFileSync('git',['show',baseline+':'+file],{encoding:'utf8'}).replaceAll('\r\n','\n');
  const testSource=fs.readFileSync('tests/week4-analytics.test.cjs','utf8');const block=testSource.slice(testSource.indexOf("test('phase4 existing Week3 auth/write handlers"));
  function run(mutate){vm.runInNewContext(block,{test:(_name,fn)=>fn(),require:name=>name==='node:child_process'?cp:require(name),assert,
    fs:{readFileSync(file){return mutate(file,head(file));}}});}
  run((_file,text)=>text);
  assert.throws(()=>run((file,text)=>file==='week2.js'?text.replace('Outcome unknown. Writes remain blocked.','Altered authorization handling.'):text));
  assert.throws(()=>run((file,text)=>file==='supabase/config.toml'?text+'\n# unauthorized change':text));
});

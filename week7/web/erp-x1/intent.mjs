const require=x=>{if(!x)throw Error('Invalid request')}
const id=x=>{require(typeof x==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x));return x}
export function quantity(s){
 require(typeof s==='string'&&s.length<=40&&/^[0-9]+(\.[0-9]{1,2})?$/.test(s))
 const [i,f='']=s.split('.'),n=BigInt(i+f.padEnd(2,'0'))
 require(n>0n&&n<=999999999999n)
 return String(n/100n)+'.'+String(n%100n).padStart(2,'0')
}
const shape=(v,keys)=>require(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k)))
function parts(list,confirm){
 require(Array.isArray(list));const seen=new Set()
 return list.map(p=>{
 shape(p,confirm?['source_id','quantity','evidence_reference']:['source_id','quantity'])
 let r={source_id:id(p.source_id),quantity:quantity(p.quantity)}
 require(!seen.has(r.source_id));seen.add(r.source_id)
 if(confirm){const s=p.evidence_reference;require(typeof s==='string'&&s.trim()&&[...s].length<=256&&!/[\p{C}\p{Zl}\p{Zp}]|[^\S ]/u.test(s));r.evidence_reference=s}
 return r
 }).sort((a,b)=>a.source_id<b.source_id?-1:1)
}
export function canonical(kind,b){
 const allowed={receiving:['supplier_id','expires_on'],fifo:['confirmations'],fefo:[],waste:['selections','waste_reason']}
 require(Object.hasOwn(allowed,kind));shape(b,['ingredient_id','quantity','request_id','replacement',...allowed[kind]])
 require(id(b.request_id)[14]==='4'&&/[89ab]/.test(b.request_id[19]))
 const x={ingredient_id:id(b.ingredient_id),quantity:quantity(b.quantity)}
 if(Object.hasOwn(b,'replacement'))x.replacement=id(b.replacement)
 if(kind==='receiving'){
 const d=b.expires_on??null
 if(d!==null)require(typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&!d.startsWith('0000')&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d)
 Object.assign(x,{action:'INCOMING',supplier_id:b.supplier_id==null?null:id(b.supplier_id),expires_on:d,transaction_date:null})
 }else{
 const waste=kind==='waste'
 Object.assign(x,{action:waste?'WASTE':'CONSUMPTION',policy_code:{fifo:'FIFO_CONFIRMED_UNDATED',fefo:'FEFO_DATED_ONLY',waste:'EXPLICIT_WASTE'}[kind],policy_version:waste?'v1':'v2',waste_reason:b.waste_reason??null,selections:parts(waste?b.selections:[],false),confirmations:parts(Object.hasOwn(b,'confirmations')?b.confirmations:[],true)})
 if(waste)require(['spoiled','damaged','other'].includes(x.waste_reason)&&x.selections.reduce((n,p)=>n+BigInt(p.quantity.replace('.','')),0n)===BigInt(x.quantity.replace('.','')))
 }
 const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v
 return JSON.stringify(sorted(x)).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
}
const extensionFields={
 edit:'target revision name category',supplier:'target revision name phone email active',
 restaurant:'target revision name zone active',invite:'email',assign:'target role',
 member:'target revision role active',count:'target expected counted source reason',
 reverse:'target reason',hold:'target reason evidence',note:'target reason evidence',releasehold:'target reason evidence'
}
function extension(kind,b){
 const keys=extensionFields[kind].split(' ')
 shape(b,['request_id',...keys,...(kind==='count'?['replacement']:[])])
 require(id(b.request_id)[14]==='4'&&/[89ab]/.test(b.request_id[19]))
 const x={action:kind,policy:'ext-1'}
 if(Object.hasOwn(b,'replacement'))x.replacement=id(b.replacement)
 for(const k of keys){
 let v=b[k]
 if(k==='target'||k==='source'){
 if(v!==null||!(k==='source'||['supplier','restaurant'].includes(kind)))id(v)
 }else if(k==='revision')require(Number.isSafeInteger(v)&&v>=0&&v<2147483647&&(b.target!==null||v===0))
 else if(k==='active')require(typeof v==='boolean')
 else if(['expected','counted'].includes(k))v=typeof v==='string'&&v.length<=40&&/^0+(\.0{1,2})?$/.test(v)?'0.00':quantity(v)
 else{
 require(typeof v==='string'&&!/\p{C}/u.test(v))
 v=v.normalize('NFC').trim().replace(/\s+/gu,' ')
 require(v.length<=(['reason','evidence'].includes(k)?300:200)&&v.length>=(['reason','evidence'].includes(k)?3:['phone','email'].includes(k)?0:1))
 if(k==='role')require(['viewer','operator','admin'].includes(v))
 if(k==='email'&&(v||kind==='invite')){require(/^[^ @]+@[^ @]+\.[^ @]+$/.test(v));v=v.toLowerCase()}
 }
 x[k]=v
 }
 return JSON.stringify(x).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
}
export function intent(kind,b){
 if(Object.hasOwn(extensionFields,kind))return extension(kind,b)
 if(['fifo','fefo','receiving','waste'].includes(kind))return canonical(kind,b)
 require(['threshold','create','deactivate','reactivate'].includes(kind))
 require(id(b.request_id)[14]==='4'&&/[89ab]/.test(b.request_id[19]))
 const x={action:kind}
 if(kind==='create'){
 shape(b,['request_id','name','unit','category'])
 require(typeof b.name==='string'&&b.name.trim()&&b.name.length<=200&&!/\p{C}/u.test(b.name)&&['kg','g','l','ml','each','lb','pt','fl oz'].includes(b.unit))
 require(typeof b.category==='string'&&b.category.trim()&&b.category.length<=200&&!/\p{C}/u.test(b.category))
 x.category=b.category.trim();x.name=b.name.normalize('NFC').trim().replace(/\s+/gu,' ');x.unit=b.unit
 }else{
 shape(b,kind==='threshold'?['request_id','ingredient_id','quantity']:['request_id','ingredient_id'])
 x.ingredient_id=id(b.ingredient_id)
 if(kind==='threshold'&&b.quantity===null)x.quantity=null
 else if(kind==='threshold'){
 require(typeof b.quantity==='string'&&b.quantity.length<=40)
 x.quantity=/^0+(\.0{1,2})?$/.test(b.quantity)?'0.00':quantity(b.quantity)
 }
 }
 return JSON.stringify(x).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
}



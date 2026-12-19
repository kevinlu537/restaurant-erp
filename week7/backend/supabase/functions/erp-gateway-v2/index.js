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



import postgres from 'npm:postgres@3.4.7'
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@6.1.0'
const ref='fzmnjhjxzscyzposwfmz',origin='https://'+ref+'.supabase.co',host='db.'+ref+'.supabase.co'
function envOrigin(){return Deno.env.get('ERP2_SITE_ORIGIN')}
const issuer=origin+'/auth/v1',mark='ERP-I1-3be8f3d1-ff5c-43cc-8c41-18ef09bdba2a',client=envOrigin()
const jwks=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks.json'),{timeoutDuration:4500,cooldownDuration:10000})
const env=k=>Deno.env.get(k)
const pin=()=>client==='https://gateway-restaurant-erp.pages.dev'&&env('ERP2_LIVE_APPROVAL')==='RC2-enabled'&&env('SUPABASE_URL')===origin&&env('ERP2_MARK')===mark
const headers={'content-type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':client,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS',Vary:'Origin'}
const send=(code,v)=>new Response(JSON.stringify(v),{status:code,headers})
const denied=()=>send(403,{status:'DENIED'})
const make=()=>postgres({host,port:5432,database:'postgres',username:'erp2_login',password:env('ERP2_PROD_PASS'),ssl:{rejectUnauthorized:true,servername:host,ca:env('ERP2_PROD_CA')},max:1,prepare:false,connect_timeout:6,idle_timeout:4,max_lifetime:25,debug:false,onnotice:()=>{}})
const validId=s=>typeof s==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s)
async function authenticate(req){
 const auth=req.headers.get('authorization')||''
 if(!/^Bearer [\w.-]{30,6000}$/.test(auth))throw Error()
 const {payload,protectedHeader}=await jwtVerify(auth.slice(7),jwks,{algorithms:['ES256'],issuer,audience:'authenticated',requiredClaims:['sub','exp','iat','session_id']})
 if(!protectedHeader.kid||!validId(payload.sub)||payload.role!=='authenticated')throw Error()
 const u=await fetch(issuer+'/user',{headers:{apikey:env('SUPABASE_ANON_KEY'),Authorization:auth},redirect:'error',signal:AbortSignal.timeout(5000)})
 if(!u.ok||(await u.json()).id!==payload.sub)throw Error()
 return payload.sub
}
let activeRequests=0
Deno.serve(async req=>{
 if(activeRequests>=2)return send(503,{status:"BUSY"})
 activeRequests++
 try{
 const start=performance.now()
 if(!pin()||req.headers.get('origin')!==client)return denied()
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST')return send(405,{status:'METHOD'})
 if(!env('ERP2_PROD_GATE')||!env('ERP2_PROD_CA')||!env('ERP2_PROD_PASS'))return denied()
 if(!req.headers.get('content-type')?.startsWith('application/json'))return send(415,{status:'FORMAT'})
 let b
 try{
 let n=0,raw='',decoder=new TextDecoder('utf-8',{fatal:true})
 for await(const part of req.body){n+=part.length;if(n>8192)return send(413,{status:'SIZE'});raw+=decoder.decode(part,{stream:true})}
 b=JSON.parse(raw+decoder.decode())
 if(!b||typeof b!=='object'||Array.isArray(b))throw Error()
 }catch{return send(400,{status:'INVALID'})}

 let sub
 try{sub=await authenticate(req)}catch{return send(401,{status:'UNAUTHORIZED'})}
 const {site=null,op,kind=null,body}=b
 let raw=null,k=null
 try{
 require(['sites','read','submit','verify','recover'].includes(op))
 if(op!=='sites')id(site)
 if(op==='sites'||op==='read')shape(b,op==='sites'?['op']:['op','site'])
 else{
 shape(b,['op','kind','site','body'])
 require(typeof kind==='string')
 raw=intent(kind,body)
 k=body.request_id
 }
 }catch{return send(400,{status:'INVALID'})}
 const worker=crypto.randomUUID(),timings=[]
 let db,backend
 try{
 db=make()
 const now=()=>performance.now()
 const check=async sql=>{
 const [r]=await sql.unsafe("select session_user as login,current_database() as db,pg_backend_pid() as pid,coalesce(current_setting('erp2.site',true),'') as scope,(select ssl from pg_stat_ssl where pid=pg_backend_pid()) as tls")
 if(!pin()||!r.tls||r.login!=='erp2_login'||r.db!=='postgres'||r.scope||(backend&&backend!==r.pid))throw Error()
 backend=r.pid
 }
 const conn=now()
 await check(db)
 const connectMs=Math.round(now()-conn)
 const call=async(action,generation=null)=>{
 const begin=now()
 let acquired
 const result=await db.begin(async tx=>{
 acquired=now()
 await tx.unsafe("SET LOCAL statement_timeout='5s'")
 await tx.unsafe("SET LOCAL lock_timeout='1500ms'")
 await tx.unsafe("SET LOCAL search_path=pg_catalog,pg_temp")
 await check(tx)
 const [v]=await tx.unsafe('select erp2.dispatch($1,$2,$3,$4,$5,$6,$7,$8,$9) as reply',[env('ERP2_PROD_GATE'),sub,site,action,k,kind,raw,worker,generation])
 return v.reply
 })
 timings.push({action,beginMs:Math.round(acquired-begin),transactionMs:Math.round(now()-acquired)})
 await check(db)
 return result
 }
 let result=await call(({submit:'prepare',recover:'retry'})[op]||op)
 if(op==='submit'&&result.status==='PREPARED'&&result.fresh)result=await call('claim')
 if(['submit','recover'].includes(op)&&result.status==='DISPATCHING'&&result.generation&&timings.at(-1).action!=='prepare')result=await call('apply',result.generation)
 // Approval is durable. Never resend on replay or an uncertain delivery.
 if(kind==='invite'&&result.status==='COMMITTED'){
 result.delivery='disabled'
 const approved=(env('ERP2_ALLOWED_INVITES')||'').split(',').includes(JSON.parse(raw).email)
 const service=env('SUPABASE_SERVICE_ROLE_KEY')
 if(approved&&service){
 try{
 const response=await fetch(issuer+'/invite?redirect_to='+encodeURIComponent(client+'/'),{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify({email:JSON.parse(raw).email}),redirect:'error',signal:AbortSignal.timeout(4500)})
 result.delivery=response.ok?'accepted':'check with administrator'
 }catch{result.delivery='unknown'}
 }
 }
 const code=({DENIED:403,REQUEST_CONFLICT:409,UNAVAILABLE:404,REJECTED:422,FENCED:409,PENDING:202,PAUSED:503})[result.status]??200
 return send(code,{...result,timing:{connectMs,timings,elapsedMs:Math.round(now()-start)}})
 }catch{return send(503,{status:k?'OUTCOME_UNKNOWN':'UNAVAILABLE'})}
 finally{if(db)await db.end({timeout:1}).catch(()=>{})}
 }finally{activeRequests--}
})

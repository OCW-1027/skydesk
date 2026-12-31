// Run in a VM with a local clock. Capability flags only, no credentials or network.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../server/garrula_api.js',import.meta.url),'utf8');
const code=src.slice(src.indexOf('const ADSB_RE ='),src.indexOf('async function admin(R)'));
let t=Date.UTC(2026,11,22),n=0,bad=0,broken=false,ccalls=[],bg=[],calls=[],queue=[],safe=true,cache=new Map();
const saved=()=>[...cache.keys()].filter(k=>k.includes('/v2?')).length;
function check(k,ok){n++;bad+=+!ok;console.log(ok?'ok':'FAIL',k)}
const db={
 async match(k){if(broken==='read')throw Error();return cache.get(k)?.exp>t?cache.get(k).v.clone():null},
 async put(k,v){
   if(broken==='write')throw Error();
   const ttl=Number(v.headers.get('cache-control').match(/max-age=(\d+)/)[1]);
   ccalls.push(ttl);
   safe&&=!/authorization|x-api-key|bearer|airplanes_live_key|fr24_api_key/i.test(k+JSON.stringify([...v.headers])+await v.clone().text());
   cache.set(k,{exp:t+ttl*1000,v:v.clone()});
 }
};
const api=runInNewContext(code+'\nadsbGet',{URL,Response,AbortController,now:()=>t,caches:{default:db},setTimeout,clearTimeout,
 bg:(_,p)=>bg.push(p.catch(()=>{})),str:(s,l)=>typeof s==='string'?s.trim().slice(0,l):'',
 J:(j,status=200)=>({...j,status}),E:()=>({status:400}),
 fetch:async(url,o)=>{
   const u=new URL(url),h=o.headers;
   calls.push(u.hostname.split('.').slice(-2)[0]);
   safe&&=!(u.username||u.password||/key|bearer|true/i.test(url));
   safe&&=('X-API-Key' in h)===(u.hostname==='api.airplanes.live');
   safe&&=('Authorization' in h)===(u.hostname==='fr24api.flightradar24.com');
   const r=queue.shift();if(!r)throw Error();
   return typeof r==='number'?new Response(null,{status:r}):new Response(JSON.stringify(r.j),{headers:r.h});
 }});
const row={flight:'VLA101 ',lat:35,lon:128,seen:1};
const ok=(h={})=>({j:{ac:[row]},h});
async function run(flags,replies,host='a.invalid',count=1){
  calls=[];ccalls=[];bg=[];queue=[...replies];
  const q=Array.from({length:count},(_,i)=>'VLA'+(i+101)).join(',');
  const env=new Proxy({}, {get:(_,k)=>flags.includes(k)});
  const r=await api({url:new URL('https://'+host+'/api/g/adsb?c='+q),env});
  await Promise.all(bg);
  safe&&=!/authorization|x-api-key|bearer|airplanes_live_key|fr24_api_key/i.test(JSON.stringify(r));
  return r;
}
const ap=['AIRPLANES_LIVE_KEY'],fr=['FR24_API_KEY'];
for(const [cc,more,want] of [
  ['',{},0],['max-age=90',{},0],['PUBLIC, max-age=90',{},30],['public,max-age=10',{Age:'3'},7],
  ['public,max-age=10',{Age:'10'},0],['private,public',{},0],['public,no-cache',{},0],['public,no-store',{},0],
  ['public',{Vary:'Authorization'},0],['public',{Vary:'Accept, X-API-Key'},0],
  ['x-public, max-age=30',{},0],['ext="public"',{},0],['public',{Vary:'*'},0]
]){
 cache.clear(); const r=await run(ap,[ok({'Cache-Control':cc,...more})]);
 check('cache '+cc+' '+JSON.stringify(more),r.ac?.[0].lat===35&&saved()===+!!want&&(ccalls[0]||0)===want);
}
cache.clear();
await run(ap,[ok({'Cache-Control':'public'})]);t+=29000;
let r=await run(ap,[]);check('cache age',calls.length===0&&r.ac[0].seen===30);
t+=1000;r=await run(ap,[ok()]);check('cache expiry',calls.join()==='airplanes');
cache.clear();r=await run([], [403,429]);check('no key',r.paid===0&&calls.join()==='adsb,adsb');
cache.clear();r=await run(ap,[403,403,429]);check('denied',r.paid===1&&r.status===503&&ccalls.join()==='300,300,300');
check('distinguish denial',r.issues?.includes('alAccess'));
t+=299000;r=await run(ap,[]);check('299 s',r.status===503&&!calls.length);
check('wait notice',r.issues?.includes('alWait'));
r=await run(ap,[ok()],'b.invalid');check('other host',r.ok&&calls.join()==='airplanes');
t+=1000;r=await run(ap,[429,ok()]);check('300 s and second source',r.ok&&calls.join()==='airplanes,adsb');
t+=31000;r=await run(ap,[ok()]);check('429 skip only one',r.ok&&calls.join()==='adsb');
for(broken of ['write','read']){
 cache.clear();await run(ap,[403,403,429]);r=await run(ap,[403,ok()]);
 check('cache '+broken+' failure',r.ok&&calls.length===2);
}
broken=false;cache.clear();
for(let i=0;i<2;i++){
 r=await run(fr,[402,403,429]);check('FR24 repeated 402 '+i,r.paid===1&&calls[0]==='flightradar24'&&calls.length===(i?1:3));
}
check('billing notice',r.issues?.includes('fr402'));
cache.clear();r=await run(ap,[429,403,429]);check('limit notice',r.issues?.includes('alLimit'));
cache.clear();r=await run([...fr,...ap],[402,ok()]);
check('keyed fallback',r.ok&&calls.join()==='flightradar24,airplanes'&&r.ac[0].lat===35);
check('keep FR24 hold after successful fallback',r.issues?.includes('fr402')&&!r.partial);
cache.clear();r=await run(ap,[{j:{ac:[]}}]);check('empty ac',r.ok&&r.ac[0].none===1&&calls.length===1);
cache.clear();r=await run([...fr,...ap],[{j:{data:Array.from({length:15},(_,i)=>({...row,flight:'VLA'+(i+101)}))}},402,403,403,429],'a.invalid',16);
check('first page still visible after all remaining sources fail',r.ok&&r.partial===1&&r.ac.length===16&&r.ac.filter(a=>!a.none).length===15&&r.ac[15].none===1&&r.ac[15].unavailable===1&&r.issues?.includes('fr402'));
check('header placement and redaction',safe);
console.log({tests:n,failed:bad});process.exitCode=bad?1:0;

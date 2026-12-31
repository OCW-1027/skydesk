// No external traffic. Only the position handlers receive these synthetic inputs.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../server/garrula_api.js',import.meta.url),'utf8');
const code=src.slice(src.indexOf('const ADSB_RE ='),src.indexOf('async function admin(R)'));
let clock=Date.UTC(2026,0,1), replies=[], jobs=[], requests=[], store=new Map(), tests=0, failed=0;
const db={match:async k=>(store.get(String(k))?.exp>clock?store.get(String(k)).r.clone():null),put:async(k,r)=>{store.set(String(k),{r:r.clone(),exp:clock+Number((r.headers.get('Cache-Control')||'').match(/max-age=(\d+)/)?.[1]||0)*1000});}};
const stub=async (url,opt)=>{
  const u=new URL(url), q=u.searchParams.get('callsigns')||u.pathname.split('/').at(-1);
  requests.push([u.hostname,q.split(',').length,opt.headers['Accept-Version']==='v1'&&/^Bearer /.test(opt.headers.Authorization||''),u.pathname,opt.headers['X-API-Key']||'']);
  const a=replies.shift();
  if(a==='network'||!a)throw Error('offline');
  if(a==='timeout')return new Promise((_,reject)=>opt.signal.addEventListener('abort',()=>reject(Error('timeout'))));
  if(typeof a==='number')return new Response('',{status:a});
  if(a.st)return new Response('',{status:a.st,headers:a.h});
  return new Response(a==='bad'?'!':JSON.stringify(a.body||a),{headers:{'Cache-Control':a.cc||'public, max-age=120',...a.h}});
};
const api=runInNewContext(code+'\nadsbGet',{URL,Response,AbortController,caches:{default:db},fetch:stub,Date:class extends Date { static now(){return clock;} },now:()=>clock,
  setTimeout:(f,d)=>setTimeout(f,d===6000?3:d),clearTimeout,
  J:(o,st=200)=>({...o,status:st}),E:(err,status=400)=>({status,err}),bg:(_,p)=>jobs.push(p.catch(()=>{})),str:(x,n)=>typeof x==='string'?x.trim().slice(0,n):''});
const pos={flight:'KAL101',lat:37.5,lon:124.5,seen:3,alt_baro:22000,gs:380,track:360};
const ok={ac:[pos]},fr={callsign:'KAL101 ',type:'A320',reg:'VL001',lat:42,lon:130,alt:35000,gspeed:437,track:117,timestamp:new Date(clock-7000).toISOString()};
async function run(answers,fr24=false,count=1,reset=true,host='a.invalid',extra={}){
  if(reset)store.clear();requests=[];jobs=[];replies=[...answers];
  const q=Array.from({length:count},(_,i)=>'KAL'+(i+101)).join(',');
  const R={url:new URL('https://'+host+'/api/g/adsb?c='+q),env:{FR24_API_KEY:fr24,...extra}};
  let r;try{r=await api(R)}catch{r={status:500}}
  await Promise.all(jobs);return r;
}
function check(label,a){tests++;if(!a)failed++;console.log(a?'ok  ':'FAIL',label,requests.map(x=>x[0].split('.')[0]+'/'+x[1]).join(' '));}
for(const a of [429,403,402,502,'network','timeout','bad',{}, {error:'not available'}, {data:[null]}]){
 const r=await run([a,ok],true,16);
 check('FR fallback '+(typeof a==='object'?'shape':a),r.ac?.[0].lat===pos.lat&&requests.length===2);
}
let r=await run([429,403,502,'network'],true);
check('all unavailable',r.status===503&&r.lim===1&&!/Bearer|offline/.test(JSON.stringify(r))&&requests.map(x=>x[0]).join()==='fr24api.flightradar24.com,opendata.adsb.fi,api.adsb.lol'&&r.paid===1);
for(const a of [{}, {ac:{}},{ac:[null]}, {error:'unsupported'},'bad','timeout']){
 r=await run([a,{aircraft:[pos]}]);check('ADS fallback',r.ac?.[0].lat===pos.lat&&requests.length===2);
}
r=await run([{ac:[]},ok]);check('empty accepted',r.ac?.[0].none===1&&requests.length===1);
r=await run([{data:[]},ok],true);check('FR empty accepted',r.ac?.[0].none===1&&requests.length===1);
r=await run([{ac:[{...pos,lat:null,lon:null,seen:0},{...pos,lat:100,seen:1},pos]}]);check('valid coordinates only',r.ac?.[0].lat===37.5);
r=await run([{ac:[{...pos,lat:32,seen:8},{...pos,lat:33,seen:2},pos]}]);check('freshest',r.ac?.[0].lat===33);
r=await run([{data:[fr]}],true);const v=r.ac?.[0];check('converted',v?.cs==='KAL101'&&v.t==='A320'&&v.r==='VL001'&&v.alt===35000&&v.gs===437&&v.trk===117&&v.seen===7&&v.gnd===0&&v.lat===42&&v.lon===130);
r=await run([{data:[{...fr,alt:0,gspeed:11}]}],true);check('taxi',r.ac?.[0].gnd===1);
r=await run([{data:[{...fr,alt:0,gspeed:83}]}],true);check('high speed',r.ac?.[0].gnd===0);
r=await run([{data:[{...fr,lat:28,timestamp:'invalid'},fr]}],true);check('bad timestamp not newer',r.ac?.[0].lat===42);
for(const n of [16,30,40]){
 const all=Array.from({length:n},(_,i)=>({...fr,callsign:'KAL'+(i+101)}));
 r=await run([0,15,30].map(i=>({data:all.slice(i,i+15)})),true,n);
 check('batch '+n,r.ac?.filter(x=>!x.none).length===n&&requests.map(x=>x[1]).join()===({16:'15,1',30:'15,15',40:'15,15,10'})[n]&&requests.every(x=>x[2]&&x[3]==='/api/live/flight-positions/full'));
}
r=await run([{data:[fr]},402,{ac:[{...pos,flight:'KAL116'}]}],true,16);check('successful first page retained',r.ac?.[0].lat===42&&r.ac[15].lat===37.5);
await run([{body:{data:[fr]},cc:'private, no-store'}],true);check('no-store',!store.size);
await run([ok]);clock+=12000;r=await run([],false,1,false);check('cache age',!requests.length&&r.ac?.[0].seen===15);
clock+=19000;r=await run([ok],false,1,false);check('expired',requests.length===1);
await run([{data:[fr]}],true);r=await run([{data:[]}],true,1,false,'b.invalid');check('separate hosts',requests.length===1&&r.ac?.[0].none===1);
await run(['bad',ok]);r=await run([ok],false,1,false);check('invalid response not cached',r.status===200);
// 3.144.4 airplanes.live 키 · 403/429 자료원 5분 건너뛰기 · 키 없음 표시
r=await run([ok],false,1,true,'a.invalid',{AIRPLANES_LIVE_KEY:'k1'});check('airplanes.live key first',requests[0]?.[0]==='api.airplanes.live'&&requests[0][4]==='k1'&&r.ac?.[0].lat===pos.lat&&/airplanes/.test(r.src));
r=await run([403,429]);check('no key: lim without paid',r.status===503&&r.paid===0&&requests.length===2);
r=await run([ok],false,1,false);check('403/429 sources skipped 5 min',r.status===503&&requests.length===0&&/건너뜀/.test(r.err));
clock+=301000;r=await run([ok],false,1,false);check('skip expires',r.ac?.[0].lat===pos.lat&&requests.length===1);
// 3.195.0 adsb.lol 무료 키: 먼저 조회 · 남은 횟수로 재사용 시간 · Retry-After · 키 값은 응답에 없음
const L={ADSB_LOL_KEY:'k2'},lolR=n=>({body:ok,cc:'no-store',h:{'x-ratelimit-remaining':String(n)}});
clock=Date.UTC(2026,0,2);r=await run([lolR(1000)],false,1,true,'a.invalid',L);check('lol key first',requests.length===1&&requests[0][0]==='api.adsb.lol'&&requests[0][4]==='k2'&&r.ac?.[0].lat===pos.lat&&r.ttl===173&&!/k2/.test(JSON.stringify(r)));
clock+=172000;r=await run([],false,1,false,'a.invalid',L);check('lol reused until ttl',!requests.length&&r.ttl===1&&r.ac?.[0].seen===175);
clock+=2000;r=await run([lolR(5)],false,1,false,'a.invalid',L);check('lol few left: 10 min',requests.length===1&&r.ttl===600);
r=await run([lolR(999999)],false,1,true,'a.invalid',L);check('lol many left: 1 min floor',r.ttl===60);
r=await run([{body:ok}],false,1,true,'a.invalid',L);check('lol unknown left',r.ttl===120);
r=await run([lolR(1000)],false,16,true,'a.invalid',L);check('lol one bundle',requests.length===1&&requests[0][1]===16);
r=await run([{st:429,h:{'retry-after':'1800'}},ok],false,1,true,'a.invalid',L);check('lol 429 falls back',r.ac?.[0].lat===pos.lat&&requests.map(x=>x[0]).join()==='api.adsb.lol,opendata.adsb.fi'&&!r.ttl);
clock+=1700000;r=await run([ok],false,1,false,'a.invalid',L);check('lol waits retry-after',requests[0]?.[0]==='opendata.adsb.fi');
clock+=110000;r=await run([lolR(900)],false,1,false,'a.invalid',L);check('lol resumes',requests[0]?.[0]==='api.adsb.lol');
r=await run([401,403],false,1,true,'a.invalid',L);check('lol key rejected',r.status===503&&r.paid===1&&r.issues.includes('lolAccess')&&!/k2/.test(JSON.stringify(r)));
r=await run([{data:[fr]}],true,1,true,'a.invalid',L);check('FR24 still first',requests[0][0]==='fr24api.flightradar24.com'&&requests.length===1);
// 3.199.2 편 번호 앞의 0: TWB041로 보내는 편도 TW041에서 찾음(12/31 실제 자료), JAL25처럼 0이 없는 편도 그대로
async function one(c,ans,fr24=false){store.clear();requests=[];jobs=[];replies=[ans];const u=[],R={url:new URL('https://z.invalid/api/g/adsb?c='+c),env:{ADSB_LOL_KEY:'k3',...(fr24?{FR24_API_KEY:'k'}:{})}};const r=await api(R);await Promise.all(jobs);return r;}
r=await one('TWB41,TWB055,JAL25,TWB642',{ac:[{...pos,flight:'TWB041 '},{...pos,flight:'TWB055',lat:20},{...pos,flight:'JAL25',lat:30},{...pos,flight:'TWB6420'}]});
check('zero padded callsigns',r.ac.map(x=>x.q+':'+(x.none?'-':x.cs)).join()==='TWB41:TWB041,TWB55:TWB055,JAL25:JAL25,TWB642:-'&&requests.length===1&&requests[0][1]===7&&/TWB41,TWB041,TWB55,TWB055,JAL25,JAL025,TWB642$/.test(decodeURIComponent(requests[0][3])));
r=await one('TWB41',{data:[{...fr,callsign:'TWB041'}]},true);check('zero padded FR24',r.ac[0].cs==='TWB041'&&requests[0][1]===2);
r=await one(Array.from({length:81},(_,i)=>'TWB'+(i+101)).join(','),ok);check('over 80 rejected',r.status===400&&!requests.length);
console.log({tests,failed});process.exitCode=failed?1:0;

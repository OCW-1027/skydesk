/* W541-12: Worker /kick-news — 실행 상태 확인 실패 · 연결 오류면 실행 요청을 보내지 않고 503 retry */
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url';
const here = path.dirname(url.fileURLToPath(import.meta.url)), C = [path.join(here, '../../worker/index.js'), path.join(here, '../../skydesk/worker/index.js')].find(f => fs.existsSync(f));
fs.copyFileSync(C, '/tmp/_wk_kick.mjs'); const W = (await import('/tmp/_wk_kick.mjs')).default;
let calls=[];const mode={v:'fail'};
globalThis.fetch=async(u,o)=>{calls.push((o&&o.method)||'GET');if(String(u).includes('/runs?')){if(mode.v==='fail')return new Response('x',{status:500});if(mode.v==='throw')throw new Error('net');return Response.json({workflow_runs:[{status:'completed',created_at:'2020-01-01T00:00:00Z'}]});}return new Response(null,{status:204});};
const env={GH_TOKEN:'x'},req=o=>new Request('https://w.example/kick-news',{method:'POST',headers:{Origin:o||'https://liberaura-works.pages.dev'}});
const out=[];for(const m of ['fail','throw','ok']){mode.v=m;calls=[];const r=await W.fetch(req(),env,{});const j=await r.json();out.push([m,r.status,j.retry||0,j.started||0,calls.filter(x=>x==='POST').length]);}
console.log(JSON.stringify(out));const ok=out[0][1]===503&&out[0][4]===0&&out[1][1]===503&&out[1][4]===0&&out[2][3]===1&&out[2][4]===1;console.log(ok?'W541-12 ok':'FAIL');
/* 3.176.1 두 주소와 그 미리보기만 허용 */
mode.v='ok';let o2=true;for(const [o,w] of [['https://liberaura-works.pages.dev',200],['https://skydesk-commercial.pages.dev',200],['https://abc123.liberaura-works.pages.dev',200],['https://abc123.skydesk-commercial.pages.dev',200],['https://liberaura-works.pages.dev.evil.com',403],['https://xliberaura-works.pages.dev',403],['http://liberaura-works.pages.dev',403],['https://liberaura-revenue.pages.dev',403]]){const r=await W.fetch(req(o),env,{});if(r.status!==w){o2=false;console.log('FAIL',o,r.status);}}
console.log(o2?'허용 주소 ok':'FAIL 허용 주소');process.exit(ok&&o2?0:1);

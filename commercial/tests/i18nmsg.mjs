// 3.147.0 영어판 문구 뽑기: 코드에서 화면에 나가는 한국어 문구를 구문 분석으로 모두 뽑아 JSON으로 적음(shot242가 실제 번역기로 대조)
//   A 알림 · 확인 창 · 상태 글(noticeMsg · ask · confirm · .textContent= …) · data-q · 서버 오류 문구 → 번역 없음 0이어야 함
//   B 화면 틀(HTML 조각) 속 글 → 남은 수가 기준보다 늘면 안 됨(3.148에서 줄임)
// 준비: acorn · acorn-walk (npm i --no-save acorn acorn-walk, 또는 ACORN_DIR=설치한 폴더). 실행: node tests/i18nmsg.mjs 결과.json
import fs from 'node:fs';import path from 'node:path';import { createRequire } from 'node:module';import { fileURLToPath } from 'node:url';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),SRC=path.join(ROOT,'src')+'/';let acorn,walk;
try{const rq=createRequire((process.env.ACORN_DIR?path.resolve(process.env.ACORN_DIR):ROOT)+'/x.js');acorn=rq('acorn');walk=rq('acorn-walk');}catch(e){console.log('SKIP acorn 없음 — npm i --no-save acorn acorn-walk');process.exit(3);}
const H='\u0001',KO=/[가-힣]/,OPT={ecmaVersion:'latest',locations:true,allowAwaitOutsideFunction:true,allowReturnOutsideFunction:true};let SS='';
const flat=n=>{switch(n&&n.type){case 'Literal':return [typeof n.value==='string'?n.value:H];
  case 'TemplateLiteral':{let A=[''];n.quasis.forEach((q,i)=>{A=A.map(a=>a+q.value.cooked);if(n.expressions[i]){const B=flat(n.expressions[i]);A=A.flatMap(a=>(B.length?B:[H]).map(b=>a+b)).slice(0,64);}});return A;}
  case 'BinaryExpression':if(n.operator==='+'){const a=flat(n.left),b=flat(n.right);return a.flatMap(x=>b.map(y=>x+y)).slice(0,64);}return [H];
  case 'ConditionalExpression':{const q=SS.slice(n.test.start,n.test.end);if(/lang *=== *'en'|\ben\b/.test(q)&&!/!==/.test(q))return flat(n.consequent);return [...flat(n.consequent),...flat(n.alternate)];}
  case 'LogicalExpression':return n.operator==='&&'?flat(n.right):[...flat(n.left),...flat(n.right)];
  case 'SequenceExpression':return flat(n.expressions.at(-1));default:return [H];}};
const A=new Map(),B=new Map(),put=(M,f,l,kind,t)=>{if(KO.test(t)&&!M.has(kind+t))M.set(kind+t,{f,l,kind,t});};
const FN=new Set(['noticeMsg','ask','confirm','alert','prompt','saveMsg','lgMsg','teamUI','rvRun','say','i18nMsgL','msgDlg']),AT=['textContent','title','placeholder','ariaLabel'];
const files=fs.readdirSync(SRC).filter(f=>f.endsWith('.js')&&!/^data|_ui_i18n/.test(f));
for(const f of files){SS=fs.readFileSync(SRC+f,'utf8');const t=acorn.parse(SS,OPT),ad=(k,n,a)=>{for(const v of flat(a))put(A,f,n.loc.start.line,k,v);};
  walk.simple(t,{CallExpression(n){const c=n.callee,nm=c.type==='Identifier'?c.name:c.type==='MemberExpression'&&c.object.name==='window'?c.property.name:'';if(FN.has(nm)&&n.arguments[0])ad(nm,n,n.arguments[0]);},NewExpression(n){if(n.callee.name==='Error'&&n.arguments[0])ad('Error',n,n.arguments[0]);},
    AssignmentExpression(n){const p=n.left.type==='MemberExpression'&&!n.left.computed&&n.left.property.name;if(AT.includes(p))ad('.'+p,n,n.right);}});
  if(/_ui_help|_ui_tour|crew_rules|crew_auto|pay_rules|pd_rules|jp_city|_demo/.test(f))continue;
  const html=(l,h)=>{if(!KO.test(h)||!/<[a-z\/]/i.test(h))return;for(const a of h.matchAll(/(?:placeholder|title|aria-label|data-tip)="([^"]*[가-힣][^"]*)"/g))put(B,f,l,'attr',a[1]);
    for(let x of h.replace(/<[^>]*>/g,'\u0002').split('\u0002')){x=x.replace(/^[^<]*>/,'').replace(/<.*$/s,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();put(B,f,l,'html',x);}};
  const skip=n=>n.callee&&n.callee.name==='tL';
  walk.ancestor(t,{TemplateLiteral(n,_,P){if(!P.some(skip))html(n.loc.start.line,n.quasis.map((q,i)=>q.value.cooked+(n.expressions[i]?H:'')).join(''));},Literal(n,_,P){if(typeof n.value==='string'&&!P.some(skip))html(n.loc.start.line,n.value);}});}
for(const f of [...files,'body.html'])for(const m of fs.readFileSync(SRC+f,'utf8').matchAll(/data-q="([^"]*[가-힣][^"]*)"/g))put(A,f,0,'data-q',m[1].replace(/\$\{[^}]*\}/g,H).replace(/&#10;/g,'\n'));
{const f='garrula_api.js';SS=fs.readFileSync(path.join(ROOT,'server',f),'utf8');const t=acorn.parse(SS,Object.assign({},OPT,{sourceType:'module'}));
  walk.simple(t,{CallExpression(n){const nm=n.callee.name||(n.callee.property&&n.callee.property.name);if(nm==='E'||nm==='X')for(const a of n.arguments)for(const v of flat(a))put(A,f,n.loc.start.line,'srv',v);},Property(n){const k=n.key.name||n.key.value;if(['err','error','warn'].includes(k))for(const v of flat(n.value))put(A,f,n.loc.start.line,'srv',v);}});}
fs.writeFileSync(process.argv[2]||'/tmp/i18nmsg.json',JSON.stringify({A:[...A.values()],B:[...B.values()]}));console.log(`A ${A.size} · B ${B.size}`);

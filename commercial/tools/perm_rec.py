# 권한 전수 시험의 기능 목록(tests/perm_routes.json)을 다시 만듦 — 다른 서버 시험들이 실제로 보내는 요청을 기록해서 모음.
# 새 기능(요청 주소)을 더했으면 그 기능의 gapi 시험을 만든 뒤 실행: python3 tools/perm_rec.py  → node tests/gapi_perm.mjs
import json,re,os,subprocess,glob,tempfile
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));LOG=os.path.join(tempfile.mkdtemp(),'req.log')
s=open(R+'/server/garrula_api.js').read();a="export async function onRequest(ctx) {\n";assert s.count(a)==1
fn=LOG+'.js';open(fn,'w').write(s.replace(a,"import __fs from 'node:fs';\n"+a+"  try { const r = ctx.request.clone(), u = new URL(r.url); let b = ''; if (r.method !== 'GET' && r.method !== 'HEAD') b = (await r.text()).slice(0, 3000); __fs.appendFileSync("+json.dumps(LOG)+", JSON.stringify([r.method, u.pathname.replace('/api/g/', ''), u.search, b]) + '\\n'); } catch (e) { }\n"))
for f in sorted(glob.glob(R+'/tests/gapi_*.mjs')):
    if re.search(r'gapi_(perm|scale|apv_mig|mig19|payn)',f):continue
    try:subprocess.run(['node',f],env=dict(os.environ,G_FN=fn),capture_output=True,timeout=240,cwd=R)
    except subprocess.TimeoutExpired:print('시간 넘음',f)
RT=json.load(open(R+'/tests/perm_routes.json')) if os.path.exists(R+'/tests/perm_routes.json') else {}
RT={k:{'q':v[0],'b':{json.dumps(sorted(b)):b for b in v[1]}} for k,v in RT.items()};n0=len(RT)
isid=lambda x,i: not(re.fullmatch(r'[a-z][a-z0-9]{0,11}',x) and not re.search(r'\d{3}',x) and i<5)
for l in open(LOG):
    m,p,q,b=json.loads(l);t='/'.join(':id' if isid(x,i) else x for i,x in enumerate(p.split('/')))
    if re.match(r'(login|setup|recover|sso|xs|logout|pw$|px$)',t):continue
    o=RT.setdefault(m+' '+t,{'q':[],'b':{}})
    if q and q not in o['q'] and len(o['q'])<25:o['q'].append(q)
    if b and len(b)<2900:
        try:j=json.loads(b)
        except Exception:continue
        if isinstance(j,dict) and json.dumps(sorted(j)) not in o['b'] and len(o['b'])<12:o['b'][json.dumps(sorted(j))]=j
json.dump({k:[v['q'],list(v['b'].values())] for k,v in sorted(RT.items())},open(R+'/tests/perm_routes.json','w'),ensure_ascii=False,separators=(',',':'))
print('기능',n0,'→',len(RT))

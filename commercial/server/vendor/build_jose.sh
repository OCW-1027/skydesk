#!/bin/sh
# jose 묶음 사본을 다시 만드는 절차(검증용). 결과가 jose.lock.json의 bundle_sha256과 같아야 함.
#   sh server/vendor/build_jose.sh   (Node 22 · npm 필요, 임시 폴더에서 실행)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); cd "$W"
npm init -y >/dev/null; npm install --silent --ignore-scripts=false esbuild@0.25.12 jose@6.3.1
python3 - "$HERE" <<'PY'
import json,sys,hashlib,subprocess,base64
L=json.load(open(sys.argv[1]+'/jose.lock.json'));open('entry.mjs','w').write(L['entry'])
integ=json.load(open('node_modules/.package-lock.json'))['packages']['node_modules/jose']['integrity'];assert integ==L['tarball_sha512'],'tarball '+integ
for f,h in L['files'].items(): assert hashlib.sha256(open('node_modules/jose/'+f,'rb').read()).hexdigest()==h,'file '+f
subprocess.run(['npx','esbuild','entry.mjs','--bundle','--format=iife','--global-name=JOSE','--target=es2022','--platform=neutral','--charset=utf8','--legal-comments=none','--outfile=out.js','--log-level=error'],check=True)
lic=open('node_modules/jose/LICENSE.md',encoding='utf-8').read().strip()
head='/* jose 6.3.1 (panva/jose) — jwtVerify · createLocalJWKSet · errors 만 묶은 사본. 고치지 말 것(지문: server/vendor/jose.lock.json).\n   만드는 법: server/vendor/build_jose.sh\n\n'+lic+'\n*/\n'
txt=head+open('out.js',encoding='utf-8').read().rstrip('\n')+'\n';h=hashlib.sha256(txt.encode()).hexdigest()
print('bundle_sha256',h,'OK' if h==L['bundle_sha256'] else 'DIFFERENT');sys.exit(0 if h==L['bundle_sha256'] else 1)
PY

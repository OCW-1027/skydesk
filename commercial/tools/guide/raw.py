"""녹화할 때 공개 자료(운항 · 공급)를 인터넷 대신 받아 둔 사본에서 줌. 사본: git clone --depth 1 -b <가지> skydesk → /home/claude/rawdata/<가지>"""
import os, re
RAW = '/home/claude/rawdata'
async def serve(pg):
    async def h(r):
        m = re.match(r'https://raw\.githubusercontent\.com/OCW-1027/skydesk/([^/]+)/([^?]+)', r.request.url); f = m and f'{RAW}/{m[1]}/{m[2]}'
        if f and '..' not in f and os.path.isfile(f): await r.fulfill(status=200, body=open(f, 'rb').read(), headers={'access-control-allow-origin': '*', 'content-type': 'application/json'})
        else: await r.fulfill(status=404, body='', headers={'access-control-allow-origin': '*'})
    await pg.route(re.compile(r'raw\.githubusercontent\.com'), h)

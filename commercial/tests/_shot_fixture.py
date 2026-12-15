import base64, gzip, json
from datetime import datetime, timezone

async def freeze(pg, market=False):
    await pg.clock.install(time=datetime(2026,12,9,0,tzinfo=timezone.utc))
    if not market:
        return
    # 2013-01 = 0. 11월부터 시험 자체의 수신 자료를 사용한다.
    oct26 = 13*12+9
    data = dict(O=['ICN'], D=['NRT'], A=['KAL'], ser=[0,0,0,1],
                ym=[oct26], f=[10], s=[1800], p=[1200])
    pub = {'from':'2026-10','to':'2026-10','rows':[['ICN','NRT','KAL',oct26,10,10,1200]]}
    def pack(x):
        return base64.b64encode(gzip.compress(json.dumps(x).encode())).decode()
    await pg.add_init_script("""(() => {
      const decode = window.atob.bind(window);
      window.atob = s => decode(typeof MKT_B64 !== 'undefined' && s===MKT_B64 ? '%s' :
        typeof MKPUB_B64 !== 'undefined' && s===MKPUB_B64 ? '%s' : s);
    })()""" % (pack(data), pack(pub)))

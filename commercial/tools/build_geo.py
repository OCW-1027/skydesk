# 세계 지도 선(Natural Earth 50m 육지 · 110m 국경, 공개 도메인) + 공항 자료(OurAirports 2026-10-22, 공개 도메인) → src/data_geo.js
import json,math,sys
WA='/tmp/wa/package/'
def topo(fn):
    t=json.load(open(WA+fn));sx,sy=t['transform']['scale'];tx,ty=t['transform']['translate'];arcs=[]
    for a in t['arcs']:
        x=y=0;p=[]
        for dx,dy in a:x+=dx;y+=dy;p.append((x*sx+tx,y*sy+ty))
        arcs.append(p)
    return t,arcs
def ring(arcs,idx):
    out=[]
    for i in idx:
        a=arcs[i] if i>=0 else arcs[~i][::-1]
        out+=a[1:] if out else a
    return out
def simp(p,eps):   # Douglas-Peucker
    if len(p)<3:return p
    keep=[False]*len(p);keep[0]=keep[-1]=True;st=[(0,len(p)-1)]
    while st:
        a,b=st.pop();ax,ay=p[a];bx,by=p[b];dx,dy=bx-ax,by-ay;L=dx*dx+dy*dy;m=0;mi=-1
        for i in range(a+1,b):
            px,py=p[i]
            if L==0:d=(px-ax)**2+(py-ay)**2
            else:
                t=max(0,min(1,((px-ax)*dx+(py-ay)*dy)/L));d=(px-ax-t*dx)**2+(py-ay-t*dy)**2
            if d>m:m=d;mi=i
        if m>eps*eps:keep[mi]=True;st+= [(a,mi),(mi,b)]
    return [q for q,k in zip(p,keep) if k]
def enc(lines):   # 구글 폴리라인 방식(정밀도 0.01°), 선마다 ' '로 구분
    def num(v):
        v=~(v<<1) if v<0 else v<<1;s=''
        while v>=0x20:s+=chr((0x20|(v&0x1f))+63);v>>=5
        return s+chr(v+63)
    out=[]
    for p in lines:
        s='';lx=ly=0
        for x,y in p:
            X=round(x*100);Y=round(y*100);s+=num(X-lx)+num(Y-ly);lx,ly=X,Y
        out.append(s)
    return ' '.join(out)
def area(p):return abs(sum(p[i][0]*p[i+1][1]-p[i+1][0]*p[i][1] for i in range(len(p)-1)))/2
t,arcs=topo('land-50m.json');land=[]
for g in t['objects']['land']['geometries']:
    polys=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]
    for poly in polys:
        r=ring(arcs,poly[0])   # 바깥 고리만(호수 등 안쪽 고리는 생략)
        if area(r)<0.03:continue
        ea=any(90<x<150 and 0<y<50 for x,y in r)   # 동아시아 · 동남아는 더 자세히
        r=simp(r,0.025 if ea else 0.07)
        if len(r)>=4:land.append(r)
t2,arcs2=topo('countries-110m.json');use={}
def walk(a):
    for x in a:
        if isinstance(x,list):walk(x)
        else:use[x if x>=0 else ~x]=use.get(x if x>=0 else ~x,0)+1
for g in t2['objects']['countries']['geometries']:walk(g['arcs'])
bord=[simp(arcs2[i],0.05) for i,n in use.items() if n>=2]
# 공항
A=json.load(open(sys.argv[1]));rows=[]
for r in A['a']:
    src,iata,icao,name,city,cc,lat,lon,el,tz,size,ja,ko,rw=r
    R=';'.join(f"{x[1]}/{x[2]}:{x[3] or ''}:{x[4] or ''}:{(x[6] or x[5] or '')[:14].replace(':','').replace(';','')}:{1 if x[8] else 0}:{1 if x[7] else 0}" for x in rw)
    rows.append('\t'.join(str(v) for v in [iata,icao or '',name,city or '',cc,round(lat,4),round(lon,4),'' if el is None else el,tz or '',size,ko or '',R]))
G={'land':enc(land),'bord':enc(bord),'apt':'\n'.join(rows),'snap':A['meta']['snapshot'],'n':len(rows)}
out='/* 자동 생성(tools/build_geo.py). 지도 선: Natural Earth 50m 육지 · 110m 국경(공개 도메인). 공항: OurAirports '+A['meta']['snapshot']+' (공개 도메인), 정기편이 있는 대형 · 중형 공항 */\nconst GEO='+json.dumps(G,ensure_ascii=False,separators=(',',':'))+';\n'
open('src/data_geo.js','w',encoding='utf-8').write(out)
print('land rings',len(land),'pts',sum(len(r) for r in land),'bord',len(bord),'sizes',len(G['land']),len(G['bord']),len(G['apt']),len(out.encode()))

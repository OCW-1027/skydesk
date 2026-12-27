# 출근 허용 지역용 나라 · 행정구역 경계(Natural Earth 1:10m, 퍼블릭 도메인) → src/geo
# 쓰는 법: python3 tools/geo/build_geo.py <원본 폴더(ne_10m_admin_0_countries.geojson, ne_10m_admin_1_states_provinces.geojson)>
# 모양: 고리마다 정수(도×scale)의 차이값 [x0,y0,dx,dy,…]. 나라 scale 100, 행정구역 scale 1000
import json,os,sys,re
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely.validation import make_valid
IN=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/geo');os.makedirs(OUT,exist_ok=True)
A0=json.load(open(IN+'/ne_10m_admin_0_countries.geojson'))['features'];A1=json.load(open(IN+'/ne_10m_admin_1_states_provinces.geojson'))['features']
MERGE={'CYN':'CYP','CNM':'CYP','ESB':'CYP','WSB':'CYP','SOL':'SOM','USG':'CUB','KAB':'KAZ','SPI':'ARG','CLP':'FRA','ALD':'FIN','IOA':'AUS','CSI':'AUS','PGA':None,'BJN':None,'SER':None,'SCR':None,'BRT':None,'KAS':None,'ATA':None}
KO={'TWN':'대만','PRK':'북한','CHN':'중국','USA':'미국','GBR':'영국','CZE':'체코','ARE':'아랍에미리트','PSX':'팔레스타인','VAT':'바티칸','TUR':'튀르키예'}
CONT={'Asia':'as','Europe':'eu','North America':'na','South America':'sa','Africa':'af','Oceania':'oc'}
CFIX={'RUS':'eu','TUR':'as','SYC':'af','MUS':'af','MDV':'as','SHN':'af','IOT':'as','SGS':'sa','ATF':'af','HMD':'oc'}
def ply(g):
    if not g.is_valid:g=make_valid(g)
    return [p for p in (g.geoms if hasattr(g,'geoms') else [g]) for p in ([p] if p.geom_type=='Polygon' else [q for q in getattr(p,'geoms',[]) if q.geom_type=='Polygon'])]
def enc(g,tol,sc,mina):
    P=sorted(ply(g),key=lambda p:-p.area);out=[];kept=[]
    for i,p in enumerate(P):   # 작은 섬은 이미 넣은 땅에서 약 3km 안일 때만 뺌(판정은 경계에서 5km까지 안으로 봄)
        if i and p.area<mina and unary_union([q.envelope if q.area<mina else q for q in kept if q.envelope.distance(p)<.03]).distance(p)<.03 and any(q.envelope.distance(p)<.03 for q in kept):continue
        kept.append(p);s=p.simplify(tol,preserve_topology=True)
        for k,r in enumerate([s.exterior]+list(s.interiors)):
            if k and abs(__import__('shapely').Polygon(r).area)<mina*4:continue
            o=[];L=None
            for x,y in list(r.coords)[:-1]:
                q=(round(x*sc),round(y*sc))
                if q==L:continue
                o+= [q[0],q[1]] if L is None else [q[0]-L[0],q[1]-L[1]];L=q
            if len(o)>=6:out.append(o)
            elif k==0:   # 아주 작은 섬 · 나라: 작은 네모
                b=p.bounds;x,y=round(b[0]*sc),round(b[1]*sc);w,h=max(1,round((b[2]-b[0])*sc)),max(1,round((b[3]-b[1])*sc));out.append([x,y,w,0,0,h,-w,0])
    return out
C={}
for f in A0:
    p=f['properties'];a=p['ADM0_A3'];t=MERGE.get(a,a)
    if t is None:continue
    c=C.setdefault(t,{'g':[]});c['g'].append(shape(f['geometry']))
    if t==a:c.update(ko=KO.get(a) or p.get('NAME_KO') or p['NAME_EN'],en=p['NAME_EN'] or p['NAME'],c=CFIX.get(a) or CONT.get(p['CONTINENT'],'oc'),i=p['ISO_A2_EH'])
# 크림반도 · 세바스토폴: 국제연합 총회 결의에 따라 우크라이나로 둠(원본은 실제 지배 기준)
CR=[f for f in A1 if f['properties'].get('iso_3166_2') in('UA-43','UA-40') or f['properties'].get('name') in('Crimea','Sevastopol')]
assert len(CR)==2,[f['properties']['name'] for f in CR]
for f in CR:
    f['properties']['adm0_a3']='UKR';g=shape(f['geometry']);C['UKR']['g'].append(g.buffer(.02))
    C['RUS']['g']=[(x if x.is_valid else make_valid(x)).difference(g.buffer(.02)) for x in C['RUS']['g']]
# 잘게 나뉜 나라는 큰 구역으로 묶음
ITA={'Abruzzo':'아브루초','Apulia':'풀리아','Basilicata':'바실리카타','Calabria':'칼라브리아','Campania':'캄파니아','Emilia-Romagna':'에밀리아로마냐','Friuli-Venezia Giulia':'프리울리베네치아줄리아','Lazio':'라치오(로마)','Liguria':'리구리아','Lombardia':'롬바르디아(밀라노)','Marche':'마르케','Molise':'몰리세','Piemonte':'피에몬테','Sardegna':'사르데냐','Sicily':'시칠리아','Toscana':'토스카나','Trentino-Alto Adige':'트렌티노알토아디제','Umbria':'움브리아',"Valle d'Aosta":'발레다오스타','Veneto':'베네토(베네치아)'}
FRA={'Île-de-France':'일드프랑스(파리)','Auvergne-Rhône-Alpes':'오베르뉴론알프','Bourgogne-Franche-Comté':'부르고뉴프랑슈콩테','Bretagne':'브르타뉴','Centre-Val de Loire':'상트르발드루아르','Corse':'코르시카','Grand Est':'그랑테스트','Hauts-de-France':'오드프랑스','Normandie':'노르망디','Nouvelle-Aquitaine':'누벨아키텐','Occitanie':'옥시타니',"Provence-Alpes-Côte-d'Azur":'프로방스알프코트다쥐르(니스)','Pays de la Loire':'페이드라루아르','Guadeloupe':'과들루프','Guyane française':'프랑스령 기아나','La Réunion':'레위니옹','Réunion':'레위니옹','Martinique':'마르티니크','Mayotte':'마요트'}
GBR={'Greater London':'그레이터런던','South East':'잉글랜드 남동부','South West':'잉글랜드 남서부','East':'잉글랜드 동부','East Midlands':'이스트미들랜즈','West Midlands':'웨스트미들랜즈','North East':'잉글랜드 북동부','North West':'잉글랜드 북서부','Yorkshire and the Humber':'요크셔험버'}
NAT={'Scotland':'스코틀랜드','Wales':'웨일스','Northern Ireland':'북아일랜드'}
KR={'KR-42':'강원특별자치도','KR-45':'전북특별자치도','KR-41':'경기도'}
import unicodedata
slug=lambda x:re.sub(r'[^A-Za-z0-9]+','_',unicodedata.normalize('NFKD',x).encode('ascii','ignore').decode()).strip('_')
S={}
for f in A1:
    p=f['properties'];a=MERGE.get(p['adm0_a3'],p['adm0_a3'])
    if a not in C or not f['geometry']:continue
    en=p.get('name_en') or p.get('name') or p.get('gn_name');ko=p.get('name_ko') or en;k=p['adm1_code'];iso=p.get('iso_3166_2') or ''
    if not en:continue
    if a=='ITA' and p.get('region'):k,en='ITA:'+slug(p['region']),p['region'];ko=ITA.get(en,en)
    elif a=='FRA' and p.get('region'):k,en='FRA:'+slug(p['region']),p['region'];ko=FRA.get(en,en)
    elif a=='GBR':
        if p['geonunit'] in NAT:en=p['geonunit'];ko=NAT[en]
        elif p.get('region') in GBR:en=p['region'];ko=GBR[en]
        k='GBR:'+slug(en)
    if a=='KOR':ko=KR.get(iso,ko);en={'KR-11':'Seoul','KR-41':'Gyeonggi','KR-28':'Incheon'}.get(iso,en)
    if a=='JPN':en=en.replace(' Prefecture','')
    q=S.setdefault(a,{}).setdefault(k,{'g':[],'ko':ko,'en':en,'iso':iso});q['g'].append(shape(f['geometry']))
W=[];NM=[];tot=0
for a,c in sorted(C.items()):
    if 'ko' not in c:print('이름 없음',a);continue
    g=unary_union([x if x.is_valid else make_valid(x) for x in c['g']]);r=enc(g,.03 if g.area>.5 else .005,100 if g.area>.5 else 1000,min(.0025,g.area*.0005))
    n=len(S.get(a,{}));n=0 if n<2 else n
    W.append([a,c['ko'],c['en'],c['c'],n,100 if g.area>.5 else 1000,r])
    if n:
        L=[]
        for k,s in S[a].items():
            g=unary_union([x if x.is_valid else make_valid(x) for x in s['g']]);L.append([k,s['ko'],s['en'],s['iso'] if a in('JPN','KOR') else '',enc(g,.01,1000,.0004)]);NM.append([k,a,s['ko'],s['en']])
        L.sort(key=lambda x:(x[3] if a=='JPN' else x[1]));b=json.dumps(L,ensure_ascii=False,separators=(',',':'));tot+=len(b.encode());open(f'{OUT}/{a}.json','w',encoding='utf8').write(b)
b=json.dumps(W,ensure_ascii=False,separators=(',',':'));open(OUT+'/world.json','w',encoding='utf8').write(b);print('나라',len(W),len(b.encode()));b2=json.dumps(NM,ensure_ascii=False,separators=(',',':'));open(OUT+'/names.json','w',encoding='utf8').write(b2);print('구역',len(NM),len(b2.encode()),'구역 자료 합',tot)

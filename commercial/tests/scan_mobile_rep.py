import json,collections,sys
d=json.load(open(sys.argv[1]));print('errs',d['E'][:3],'views',len(d['res']))
agg=collections.OrderedDict()
for tag,r in d['res'].items():
    for o in r['out']:
        if o['k']=='말줄임' and ('span.hmt' in o['p'] or o['p']=='small' or 'span.l' in o['p'] or 'hmr' in o['p'] or 'lvChip' in o['p']):continue
        k=(o['k'],o['p'],o['t']);agg.setdefault(k,[]).append(tag)
    if r['ov']>0:print('PAGE OVERFLOW',tag,r['ov'])
print(collections.Counter(k[0] for k in agg))
for k,v in agg.items():print(k[0],'|',k[1],'|',k[2][:40],'|',v[0],len(v))

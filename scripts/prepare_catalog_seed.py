"""Create a lossless CMS seed and saved review lists; never hide on import."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
s=(root/'public/catalog.html').read_text(encoding='utf8')
d=json.loads(re.search(r'<script id="catalog-data" type="application/json">(.*?)</script>',s,re.S).group(1))
individual='032 036 037 039 043 044 045 046 048 049 050 051 057 061 062 063 064 065 067 068 074 076 077 078 079 080 081 083 085 086 087 089 090 097 100 102 117 119 123 124 126 180 182 184 186 187 188 189 199 200 202 214'
numbers={int(x) for x in individual.split()}
for a,b in [(103,106),(109,110),(112,114),(127,129),(136,138),(139,143),(145,159),(160,165),(168,177)]:numbers.update(range(a,b+1))
codes=[f'QR-{n:03}' for n in sorted(numbers)]
assert all(c in {p['code'] for p in d['products']} for c in codes)
for i,p in enumerate(d['products']):p.update(status='visible',order=i,images=[p['image']])
d['categories']=[{'id':k,'name':n,'order':i,'section':section} for i,(k,n,section) in enumerate([('marble','رخام','collection'),('granite','جرانيت','collection'),('quartz','كوارتز رخام صناعي','collection'),('vip','VIP','collection'),('flooring','الترابيع والأرضيات','flooring'),('stairs','الدروج','stairs')])]
d['reviewLists']=[{'id':'review-hide','name':'أصناف المراجعة والإخفاء','productIds':[p['id'] for p in d['products'] if p['code'] in codes],'codes':codes,'note':'قائمة للمراجعة فقط. لا يُطبّق الإخفاء أو التأجيل إلا بعد مراجعة الإدارة للأكواد واعتماد العملية.'},{'id':'special-notes','name':'ملاحظات خاصة للمراجعة','productIds':[p['id'] for p in d['products'] if p['code'] in ['QR-003','QR-010','QR-027','QR-028','QR-207']],'codes':['QR-003','QR-010','QR-027','QR-028','QR-207'],'note':'تحتاج ملاحظات ومراجعة خاصة قبل أي قرار.'}]
d['schemaVersion']=1
folder=root/'data';folder.mkdir(exist_ok=True)
(folder/'catalog-seed.json').write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({'products':len(d['products']),'branches':len(d['branches']),'reviewCodes':len(codes),'hidden':0}))

"""Add the approved GR showroom tour, leaving the exterior gallery intact."""
from pathlib import Path
import io,json,re,zipfile
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[1]
out=root/'public/catalog-assets/branches/gr-showroom';out.mkdir(parents=True,exist_ok=True)
names={1:'ممر عرض الألواح والكسوات',2:'ألواح الخامات وهوية فرع GR',3:'تفاصيل عرض الخامات',4:'تنوع ألوان الألواح',5:'شعار قرارة داخل الصالة',6:'منطقة مناقشة الاختيارات',7:'عينات وتشطيبات العرض',8:'لوحة عينات الخامات',9:'تطبيقات داخل الصالة',10:'تنسيقات الألواح على الجدار والأرضية',11:'منطقة استقبال الزبائن ومقارنة العينات',12:'عينات عرض بمقاس 30 × 60',13:'عينات عرض بمقاس 80 × 80',14:'تفاصيل التنسيق داخل المعرض',15:'مجموعة عينات وتنسيقات العرض',16:'تفاصيل الألوان والعروق',17:'منظر داخلي لصالة GR',19:'جولة داخل صالة GR',20:'تفاصيل لوحة عينات 80 × 80',21:'جولة في ممر الخامات'}
photos={}
with zipfile.ZipFile(r'C:/Users/PC WORLD/Downloads/gr zip.zip') as z:
 for n,entry in enumerate(z.namelist(),1):
  if n not in names:continue
  im=ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(entry)))).convert('RGB')
  im.save(out/f'{n:02}.webp','WEBP',quality=86,method=6)
  im.thumbnail((360,360));im.save(out/f'{n:02}-thumb.webp','WEBP',quality=80,method=6)
  photos[n]={'id':f'gr-{n:02}','name':names[n],'image':f'/catalog-assets/branches/gr-showroom/{n:02}.webp','thumb':f'/catalog-assets/branches/gr-showroom/{n:02}-thumb.webp'}
p=root/'public/catalog.html';s=p.read_text(encoding='utf8');m=re.search(r'<script id="catalog-data" type="application/json">(.*?)</script>',s,re.S);d=json.loads(m.group(1))
priority=[19,2,11,4,10,12,13,5];order=priority+[n for n in names if n not in priority]
b=next(b for b in d['branches'] if b['id']==5)
b['showroom']={'title':'داخل صالة GR','cover':photos[2]['image'],'photos':[photos[n] for n in order],'previewCount':8,'intro':'صالة GR — اكتشف الخامات، قارن العينات، وناقش تفاصيل مشروعك مع فريق الفرع.','note':'صور من داخل صالة عرض فرع GR. المقاسات الظاهرة تخص عينات العرض؛ أسماء الأصناف والتوفر والمقاسات والتشطيبات المطلوبة تُؤكّد مع الفرع.'}
p.write_text(s[:m.start(1)]+json.dumps(d,ensure_ascii=False)+s[m.end(1):],encoding='utf8')
print(json.dumps({'photos':len(photos),'preview':8,'products':len(d['products'])}))

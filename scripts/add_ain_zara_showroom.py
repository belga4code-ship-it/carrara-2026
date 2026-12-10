"""Import the reviewed Ain Zara showroom photos without changing products."""
from pathlib import Path
import io,json,re,zipfile
from PIL import Image,ImageOps

root=Path(__file__).resolve().parents[1]
out=root/'public/catalog-assets/branches/ain-zara-showroom'
out.mkdir(parents=True,exist_ok=True)
names={1:'عرض ألواح وكسوات داخل الصالة',2:'نماذج الدروج والتشطيبات',3:'مغسلة مع كسوة مضيئة',4:'نموذج عمود وتفاصيل زخرفية',5:'تطبيق سطح مطبخ وكسوة خلفية',6:'عرض سطح وطاولة',7:'نماذج مغاسل وكسوات',8:'عرض كسوة مضيئة',9:'نموذج كسوة حمام ومغسلة',10:'عرض حمام بعروق متناسقة',11:'تطبيق متكامل لكسوة الحمام',12:'تنسيقات ألوان الكسوات',13:'تفاصيل ركن المغاسل والكسوات',14:'مغسلة وكسوة بألوان هادئة',15:'مغسلة بتفاصيل عروق بارزة',16:'كسوة جدارية ودرجات عرض',17:'ركن المغاسل داخل الصالة',18:'مغسلة مع لوح مضيء',19:'نموذج طاولة وسطح عمل',20:'جولة عامة داخل صالة عين زارا',21:'صالة عين زارا وهوية قرارة',23:'تنسيق ألواح بعروق متناظرة'}
archive=Path(r'C:/Users/PC WORLD/Downloads/WhatsApp Image 2026-12-03 at 12.23.39 PM.zip')
photos={}
with zipfile.ZipFile(archive) as z:
    for n,entry in enumerate(z.namelist(),1):
        if n not in names:continue
        im=ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(entry))))
        im.convert('RGB').save(out/f'{n:02}.webp','WEBP',quality=86,method=6)
        thumb=im.copy();thumb.thumbnail((360,360));thumb.convert('RGB').save(out/f'{n:02}-thumb.webp','WEBP',quality=80,method=6)
        photos[n]={'id':f'ain-zara-{n:02}','name':names[n],'image':f'/catalog-assets/branches/ain-zara-showroom/{n:02}.webp','thumb':f'/catalog-assets/branches/ain-zara-showroom/{n:02}-thumb.webp'}
p=root/'public/catalog.html';s=p.read_text(encoding='utf8')
pattern=r'(<script id="catalog-data" type="application/json">)(.*?)(</script>)'
m=re.search(pattern,s,re.S);d=json.loads(m.group(2))
priority=[21,20,3,7,11,18,19,2]
order=priority+[n for n in names if n not in priority]
b=next(b for b in d['branches'] if b['id']==4)
b['showroom']={'title':'داخل صالة عين زارا','cover':photos[21]['image'],'photos':[photos[n] for n in order],'previewCount':8,'note':'صور من داخل صالة عرض فرع عين زارا. نماذج تطبيقية للخامات؛ أسماء الأصناف والمقاسات والتشطيبات تُؤكّد مع الفرع.'}
featured={3:'bathrooms',7:'bathrooms',11:'bathrooms',18:'bathrooms',19:'kitchens',2:'decor'}
new=[dict(photos[n],category=category,branchId=4,source='showroom',branchName='عين زارا') for n,category in featured.items()]
ids={x['id'] for x in new}
d['showcase']=new+[x for x in d['showcase'] if x['id'] not in ids]
p.write_text(s[:m.start(2)]+json.dumps(d,ensure_ascii=False)+s[m.end(2):],encoding='utf8')
print(json.dumps({'showroomPhotos':len(photos),'featured':len(new),'products':len(d['products']),'webpBytes':sum(p.stat().st_size for p in out.glob('*.webp'))}))

"""Add the user-approved 40-image archive to the published catalog."""
from pathlib import Path
from io import BytesIO
import base64,hashlib,json,re
from PIL import Image,ImageOps

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'صور الخامات والأعمال/دفعة 03'
PUBLIC=ROOT/'public'; ASSETS=PUBLIC/'catalog-assets'
page=PUBLIC/'catalog.html'; html=page.read_text(encoding='utf-8')
m=re.search(r'(<script id="catalog-data" type="application/json">)(.*?)(</script>)',html,re.S)
data=json.loads(m.group(2))
labels={
'1000103429.jpg':('لوح بعروق متناظرة','slabs'),
'1000103430.jpg':('ألواح بتكوينات رمادية','slabs'),
'1000103431.jpg':('لوح بتباين أسود وفاتح','slabs'),
'1000103432.jpg':('ألواح بعروق متوازية','slabs'),
'1000103433.jpg':('لوح بنقشة حبيبية فاتحة','slabs'),
'1000103434.jpg':('ألواح بدرجات فاتحة','slabs'),
'1000103455.jpg':('لوحات وزخارف حجرية','decor'),
'1000103456.jpg':('صورة تطبيقية لحمام بعروق داكنة','bathrooms'),
'1000103457.jpg':('تشكيلة مغاسل في المعرض','bathrooms'),
'1000103458.jpg':('صورة تطبيقية لاستقبال بعروق متصلة','decor'),
'beige-stone-bathroom.jpg':('صورة تطبيقية لحمام بدرجات البيج','bathrooms'),
'cream-sculpted-basin.jpg':('مغسلة بحواف منحوتة','bathrooms'),
'dark-stone-double-vanity.jpg':('صورة تطبيقية لمغاسل بدرجات داكنة','bathrooms'),
'heart-shaped-basin.jpg':('حوض على شكل قلب','bathrooms'),
'multicolor-round-basin.jpg':('مغسلة متعددة الألوان','bathrooms'),
'showroom-basins.jpg':('مغاسل وأحواض داخل المعرض','bathrooms'),
'white-integrated-basin.jpg':('صورة تطبيقية لمغسلة مدمجة','bathrooms'),
'black-veined-counter.jpg':('سطح أسود بعروق فاتحة','decor'),
'luxury-marble-01.jpg':('صورة تطبيقية لأرضية وزخارف','decor'),
'luxury-marble-02.jpg':('صورة تطبيقية لأرضية وزخارف','decor'),
'natural-stone-slabs.jpg':('ألواح بتنسيق متناظر في الساحة','slabs'),
'dark-stone-living-room.jpg':('صورة تطبيقية لجلسة بدرجات داكنة','decor'),
'restaurant-bookmatch.jpg':('صورة تطبيقية لجدار بعروق متناظرة','decor'),
'dark-speckled-island.jpg':('صورة تطبيقية لمطبخ بنقشة حبيبية','kitchens'),
'green-stone-wood-kitchen.jpg':('صورة تطبيقية لمطبخ بدرجات خضراء','kitchens'),
'green-veined-island.jpg':('صورة تطبيقية لجزيرة مطبخ خضراء','kitchens'),
'modern-white-island.jpg':('صورة تطبيقية لجزيرة مطبخ فاتحة','kitchens'),
'white-veined-kitchen.jpg':('سطح مطبخ فاتح بعروق','kitchens'),
'tundra-grey.jpg':('تندرا جري','slabs'),
'black-white-veins.jpg':('لوح أسود بعروق بيضاء','slabs'),
'dark-gold-veins.jpg':('لوح داكن بعروق ذهبية','slabs'),
'dark-speckled-slab.jpg':('لوح بنقشة حبيبية داكنة','slabs'),
'plain-white.jpg':('لوح بدرجات بيضاء هادئة','slabs'),
'striped-stone-angle-01.jpg':('ألواح مخططة - زاوية أولى','slabs'),
'striped-stone-angle-02.jpg':('ألواح مخططة - زاوية ثانية','slabs'),
'striped-stone-front.jpg':('ألواح مخططة - منظر أمامي','slabs'),
'white-black-veins.jpg':('لوح فاتح بعروق سوداء','slabs'),
'white-bold-black-veins.jpg':('لوح فاتح بعروق سوداء بارزة','slabs'),
'white-gold-grey-veins.jpg':('لوح فاتح بعروق ذهبية ورمادية','slabs'),
'white-grey-veins.jpg':('لوح فاتح بعروق رمادية','slabs'),
}
images=[]; seen={}; duplicates=[]; manifest=[]
for p in sorted(SOURCE.rglob('*.jpg')):
    digest=hashlib.sha256(p.read_bytes()).hexdigest()
    if digest in seen:
        duplicates.append({'file':p.name,'same_as':seen[digest]}); continue
    seen[digest]=p.name
    title,group=labels[p.name]
    im=ImageOps.exif_transpose(Image.open(p)).convert('RGB'); im.thumbnail((1500,1500))
    raw=BytesIO(); im.save(raw,'JPEG',quality=88,optimize=True)
    payload=raw.getvalue(); name='collection-'+hashlib.sha256(payload).hexdigest()[:20]+'.jpg'
    (ASSETS/name).write_bytes(payload)
    record={'id':'collection-'+str(len(images)+1).zfill(2),'name':title,'category':group,'image':'/catalog-assets/'+name,'source':p.name}
    images.append(record); manifest.append(record)
assert len(images)+len(duplicates)==40
data['showcase']=images
# Only the visibly labelled Tundra Gray photograph can replace a named sample.
tundra=next(x for x in images if x['source']=='tundra-grey.jpg')
next(x for x in data['products'] if x['english']=='Tundra Gray')['image']=tundra['image']
html=html[:m.start(2)]+json.dumps(data,ensure_ascii=False).replace('</','<\\/')+html[m.end(2):]
style='''
/* User-supplied image collection */
.showcase{padding:76px 0 85px;border-top:1px solid var(--line)}
.showcase-filters{display:flex;gap:8px;flex-wrap:wrap;margin:28px 0 15px}
.showcase-filter{background:transparent;border:1px solid var(--line);padding:12px 20px;font-size:11px}
.showcase-filter.active{background:var(--ink);color:var(--white);border-color:var(--ink)}
.showcase-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:25px 18px}
.showcase-card{background:var(--white);border:1px solid var(--line);padding:0;text-align:right;min-width:0;transition:transform .2s}
.showcase-card:hover{transform:translateY(-4px)}
.showcase-card img{width:100%;height:285px;object-fit:contain;background:#e9e5dc;padding:0}
.showcase-caption{display:block;padding:16px;font-size:12px;line-height:1.8}
.showcase-caption small{display:block;margin-top:8px;font-size:9px;color:var(--gold)}
.showcase-view{display:grid;grid-template-columns:1.4fr .8fr;gap:30px;align-items:center}
.showcase-full{width:100%;height:min(68vh,720px);object-fit:contain;background:#e8e4da}
.showcase-controls{display:flex;gap:10px;margin-top:25px}.showcase-controls button{flex:1}
@media(max-width:1000px){.showcase-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.showcase-card img{height:250px}}
@media(max-width:650px){.showcase{padding:44px 0 50px}.showcase-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:15px 10px}.showcase-card img{height:215px}.showcase-caption{padding:11px;font-size:10px}.showcase-caption small{font-size:8px}.showcase-filter{font-size:10px;padding:10px 12px}.showcase-filters{gap:6px;margin-top:20px}.showcase-view{grid-template-columns:1fr;gap:20px}.showcase-full{height:48vh}.showcase-controls{margin-top:16px}}
@media print{.showcase{display:none}}
'''
if '/* User-supplied image collection */' not in html: html=html.replace('</style>',style+'\n</style>')
section='''
<section class="showcase container" id="showcase">
<div class="section-heading"><div><span class="eyebrow en">QARARAH / IMAGE GALLERY</span><h2>من الخامة إلى الفكرة</h2></div><p>صور من مجموعة قرارة: ألواح وخامات، مغاسل، وصور تطبيقية تلهم تفاصيل مشروعك.</p></div>
<div class="showcase-filters" role="group" aria-label="تصنيف معرض الصور"><button class="showcase-filter active" data-showcase-filter="all" aria-pressed="true">الكل</button><button class="showcase-filter" data-showcase-filter="slabs" aria-pressed="false">ألواح وخامات</button><button class="showcase-filter" data-showcase-filter="kitchens" aria-pressed="false">مطابخ</button><button class="showcase-filter" data-showcase-filter="bathrooms" aria-pressed="false">مغاسل وحمامات</button><button class="showcase-filter" data-showcase-filter="decor" aria-pressed="false">ديكورات وزخارف</button></div>
<p class="results-info" id="showcaseCount" aria-live="polite"></p><div class="showcase-grid" id="showcaseGrid"></div>
<button class="btn outline load-more" id="showcaseMore">عرض المزيد من الصور ↓</button>
<p class="material-note">اضغط الصورة لعرضها كاملة. الصور التطبيقية للإلهام وعرض الخامات؛ وليست توثيقاً لتنفيذ مشروع بعينه. أسماء الخامات غير المدوّنة تُؤكَّد مع فريق الفرع.</p>
</section>
'''
if 'id="showcase"' not in html: html=html.replace('<section class="brand-story"',section+'\n<section class="brand-story"')
if 'href="#showcase">معرض الصور' not in html: html=html.replace('<a href="#collection">الخامات</a>','<a href="#collection">الخامات</a><a href="#showcase">معرض الصور</a>')
js='''
// User-supplied photographs, grouped without assigning unconfirmed material names.
const SHOWCASE_TYPES={slabs:'ألواح وخامات',kitchens:'مطابخ',bathrooms:'مغاسل وحمامات',decor:'ديكورات وزخارف'};
let showcaseFilter='all',showcaseLimit=8,showcaseOpenId=null;
function showcaseRows(){return DATA.showcase.filter(x=>showcaseFilter==='all'||x.category===showcaseFilter)}
function renderShowcase(){const rows=showcaseRows();$('#showcaseCount').textContent=rows.length+' صورة في هذا العرض';$('#showcaseGrid').innerHTML=rows.slice(0,showcaseLimit).map(x=>`<button class="showcase-card" data-showcase="${x.id}" aria-label="عرض ${x.name}"><img src="${x.image}" alt="${x.name}" loading="lazy"><span class="showcase-caption">${x.name}<small>${SHOWCASE_TYPES[x.category]} · عرض الصورة كاملة ↙</small></span></button>`).join('');$('#showcaseMore').hidden=showcaseLimit>=rows.length;$('#showcaseMore').style.display=showcaseLimit>=rows.length?'none':''}
function openShowcase(id){const item=DATA.showcase.find(x=>x.id===id);if(!item)return;showcaseOpenId=id;const rows=showcaseRows(),n=rows.findIndex(x=>x.id===id);show(`<div class="showcase-view"><img class="showcase-full" src="${item.image}" alt="${item.name}"><div class="dialog-copy"><span class="eyebrow">${SHOWCASE_TYPES[item.category]}</span><h2>${item.name}</h2><p>صورة من مجموعة قرارة. تواصل مع فريق الفرع للتعرّف على اسم الخامة ومقاساتها والتشطيبات المتاحة.</p><button class="btn" data-choose>تواصل مع الفرع ↙</button><div class="showcase-controls"><button class="btn outline" data-showcase-step="-1" ${n<=0?'disabled':''}>→ السابقة</button><button class="btn outline" data-showcase-step="1" ${n>=rows.length-1?'disabled':''}>التالية ←</button></div><div class="dialog-note">${n+1} / ${rows.length} · الصورة معروضة كاملة مع شعارها الأصلي.</div></div></div>`,item.name)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.showcase){openShowcase(b.dataset.showcase)}else if(b.dataset.showcaseStep){const rows=showcaseRows(),n=rows.findIndex(x=>x.id===showcaseOpenId)+Number(b.dataset.showcaseStep);if(rows[n])openShowcase(rows[n].id)}});
$$('[data-showcase-filter]').forEach(b=>b.addEventListener('click',()=>{showcaseFilter=b.dataset.showcaseFilter;showcaseLimit=8;$$('[data-showcase-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});renderShowcase()}));
$('#showcaseMore').addEventListener('click',()=>{showcaseLimit+=8;renderShowcase()});renderShowcase();
$('#heroMarble').src=DATA.showcase.find(x=>x.source==='white-gold-grey-veins.jpg').image;$('#heroMarble').alt='لوح فاتح بعروق ذهبية ورمادية من صور قرارة';
$('#heroGranite').src=DATA.showcase.find(x=>x.source==='black-white-veins.jpg').image;$('#heroGranite').alt='لوح داكن بعروق فاتحة من صور قرارة';
document.querySelector('.stone-stage').setAttribute('aria-label','صور ألواح وخامات من قرارة');
'''
if 'const SHOWCASE_TYPES=' not in html: html=html.replace('// An export view is used',js+'\n// An export view is used')
html=html.replace('صور الخامات من الكتالوج المرجعي لقرارة.','صور المجموعة المسماة من الكتالوج المرجعي، مع صور إضافية زوّدنا بها فريق قرارة في معرض الصور.')
page.write_text(html,encoding='utf-8')
# Keep the local preview current; image files are served by the catalog site.
preview=html.replace('/catalog-assets/','https://carrara-feedback2026.netlify.app/catalog-assets/')
(ROOT/'output/electronic/Qararah_Digital_Catalog.html').write_text(preview,encoding='utf-8')
(ROOT/'tmp/catalog-batch03/manifest.json').write_text(json.dumps({'images':manifest,'duplicates':duplicates},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'archive_images':40,'unique_images':len(images),'duplicates':duplicates,'categories':{k:sum(x['category']==k for x in images) for k in ['slabs','kitchens','bathrooms','decor']}},ensure_ascii=True))

"""Convert the offline catalog into cacheable web assets for the survey site."""
from pathlib import Path
import base64, hashlib, json, re

ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'output/electronic/Qararah_Digital_Catalog.html'
html=source.read_text(encoding='utf-8')
match=re.search(r'(<script id="catalog-data" type="application/json">)(.*?)(</script>)',html,re.S)
if match is None: raise ValueError('Catalog data block not found')
data=json.loads(match.group(2))
# The story uses one warehouse photograph; the other source files remain local.
data['warehouse']=data['warehouse'][:1]
assets=ROOT/'public/catalog-assets'; assets.mkdir(parents=True,exist_ok=True)
written=set()
def convert(value):
    if isinstance(value,dict): return {k:convert(v) for k,v in value.items()}
    if isinstance(value,list): return [convert(v) for v in value]
    if isinstance(value,str) and value.startswith('data:image/'):
        header,payload=value.split(',',1); raw=base64.b64decode(payload)
        ext='png' if 'image/png' in header else 'jpg'
        name=hashlib.sha256(raw).hexdigest()[:20]+'.'+ext
        (assets/name).write_bytes(raw); written.add(name)
        return '/catalog-assets/'+name
    return value
webdata=convert(data)
webhtml=html[:match.start(2)]+json.dumps(webdata,ensure_ascii=False).replace('</','<\\/')+html[match.end(2):]
webhtml=webhtml.replace('<title>قرارة هو المرجع | الكتالوج الإلكتروني</title>',
    '<title>قرارة هو المرجع | الكتالوج الإلكتروني</title><meta name="description" content="اكتشف خامات الرخام والجرانيت والكوارتز من قرارة، وتصفّح صور الفروع وبيانات التواصل.">')
(ROOT/'public/catalog.html').write_text(webhtml,encoding='utf-8')
print(json.dumps({'assets':len(written),'html_bytes':len(webhtml.encode()),'asset_bytes':sum((assets/n).stat().st_size for n in written)}))

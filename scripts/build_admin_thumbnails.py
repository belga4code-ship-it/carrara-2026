"""Small local previews for existing assets; originals are never modified."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parent.parent
data = json.loads((root / 'data/catalog-seed.json').read_text(encoding='utf-8'))
paths = set()
def collect(value):
    if isinstance(value, str) and value.startswith('/catalog-assets/'):
        paths.add(value)
    elif isinstance(value, list):
        for item in value: collect(item)
    elif isinstance(value, dict):
        for item in value.values(): collect(item)
collect(data)
dest = root / 'public/catalog-assets/admin-thumbs'
dest.mkdir(exist_ok=True)
mapping = {}
for source in sorted(paths):
    original = root / 'public' / source.lstrip('/')
    name = hashlib.sha256(source.encode()).hexdigest()[:20] + '.webp'
    target = dest / name
    if not target.exists():
        with Image.open(original) as image:
            image = ImageOps.exif_transpose(image)
            image.thumbnail((400, 300), Image.Resampling.LANCZOS)
            image.convert('RGB').save(target, 'WEBP', quality=68, method=6)
    mapping[source] = '/catalog-assets/admin-thumbs/' + name
(root / 'data/catalog-thumbnails.json').write_text(json.dumps(mapping, indent=2), encoding='utf-8')
print(f'{len(mapping)} local previews; {sum(p.stat().st_size for p in dest.glob("*.webp"))/1024/1024:.2f} MB total; zero cloud uploads')

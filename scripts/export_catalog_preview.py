"""Create a local review page using the project images on this computer."""
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parents[1]
h=(ROOT/'public/catalog.html').read_text(encoding='utf8')
h=re.sub(r'<link rel="stylesheet" href="/(catalog-theme|catalog-tools|catalog-port-laurent|catalog-modes|catalog-departments|catalog-branches|catalog-works)\.css[^"]*">',lambda m:'<style>'+(ROOT/'public'/(m[1]+'.css')).read_text(encoding='utf8')+'</style>',h)
h=re.sub(r'/catalog-assets/[a-zA-Z0-9_./-]+\.(?:jpg|png|webp)',lambda m:(ROOT/'public'/m[0].lstrip('/')).as_uri(),h)
h=re.sub(r'<script src="/(catalog|catalog-departments|catalog-works)\.js[^"]*" defer></script>',lambda m:'<script>'+(ROOT/'public'/(m[1]+'.js')).read_text(encoding='utf8')+'</script>',h)
p=ROOT/'output/electronic/Qararah_Catalog_Review.html';p.write_text(h,encoding='utf8');print(str(p),p.stat().st_size)

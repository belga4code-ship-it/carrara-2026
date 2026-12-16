/* Rotate portrait product media for display without changing stored sources. */
(() => {
 const products = typeof DATA === 'undefined' ? [] : DATA.products;
 const naturalPhotos = new Set(products.filter(p => p.source === 'مبيعات الفرع الرئيسي').map(p => p.image));
 const sources = new Set(products.flatMap(p => [p.image, ...(p.images || [])]).filter(src => src && !naturalPhotos.has(src)).map(src => new URL(src, location.href).href));
 const rotated = new Map();
 const original = img => {
  try {return new URL(img.getAttribute('src') || '', location.href).href;} catch {return '';}
 };
 function landscape(src) {
  if (!rotated.has(src)) rotated.set(src, (async () => {
   const response = await fetch(src);
   if (!response.ok) throw Error('Image unavailable');
   const bitmap = await createImageBitmap(await response.blob());
   if (bitmap.height <= bitmap.width) {bitmap.close();return null;}
   const canvas = document.createElement('canvas');
   canvas.width = bitmap.height;canvas.height = bitmap.width;
   const context = canvas.getContext('2d');
   context.translate(canvas.width, 0);context.rotate(Math.PI / 2);
   context.drawImage(bitmap, 0, 0);bitmap.close();
   // PNG preserves the decoded pixels and transparency; no second lossy compression.
   const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
   canvas.width = canvas.height = 0;
   if (!blob) throw Error('Rotation unavailable');
   return URL.createObjectURL(blob);
  })());
  return rotated.get(src);
 }
 async function prepare(img) {
  const src = original(img);
  if (!sources.has(src) || !img.complete || !img.naturalWidth || img.naturalHeight <= img.naturalWidth || img.dataset.landscapePending === src) return;
  img.dataset.landscapePending = src;
  try {
   const url = await landscape(src);
   if (url && img.isConnected && original(img) === src) {
    img.dataset.landscapeOriginal = src;
    img.src = url;
   }
  } catch {
   // Keep the original visible if its source cannot be decoded or fetched.
   delete img.dataset.landscapePending;
  }
 }
 document.addEventListener('load', e => {if (e.target instanceof HTMLImageElement) prepare(e.target);}, true);
 document.querySelectorAll('img').forEach(prepare);
 new MutationObserver(records => {
  for (const record of records) {
   if (record.type === 'attributes' && record.target instanceof HTMLImageElement) prepare(record.target);
   for (const node of record.addedNodes) if (node instanceof Element) {
    if (node instanceof HTMLImageElement) prepare(node);
    node.querySelectorAll('img').forEach(prepare);
   }
  }
 }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['src']});
})();

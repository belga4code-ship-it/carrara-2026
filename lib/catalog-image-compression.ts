export async function compressImage(file:File){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw new Error('اختر JPG أو PNG أو WebP حتى 12 ميجابايت');
 const image=await createImageBitmap(file);const ratio=Math.min(1,1600/image.width,1600/image.height);const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);image.close();
 let blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',.82));
 if(!blob)throw new Error('تعذر ضغط الصورة');
 if(blob.size>700000)blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',.64));
 if(!blob||blob.size>1500000)throw new Error('الصورة كبيرة بعد الضغط؛ استخدم مقاسًا أصغر');
 return new File([blob],'catalog.webp',{type:'image/webp'});
}

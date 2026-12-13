import {type NextRequest} from 'next/server';
import {createHash} from 'node:crypto';
import {requireCatalogActor,requireOrigin,catalogClient,catalogResponseError,CatalogError} from '@/lib/catalog-server';
export async function POST(r:NextRequest){try{
 requireOrigin(r);await requireCatalogActor(r);
 if(Number(r.headers.get('content-length'))>1800000)throw new CatalogError('الصورة المضغوطة كبيرة؛ اختر صورة أصغر',413);
 const form=await r.formData();const file=form.get('file');
 if(!(file instanceof File)||file.size>1500000||file.type!=='image/webp')throw new CatalogError('ارفع صورة WebP مضغوطة حتى 1.5 ميجابايت');
 const bytes=Buffer.from(await file.arrayBuffer());if(bytes.subarray(0,4).toString()!=='RIFF'||bytes.subarray(8,12).toString()!=='WEBP')throw new CatalogError('محتوى الصورة غير صالح');
 const hash=createHash('sha256').update(bytes).digest('hex');const path=`optimized/${hash}.webp`;const db=catalogClient();
 const {error}=await db.storage.from('catalog-media').upload(path,bytes,{contentType:'image/webp',cacheControl:'31536000',upsert:false});
 if(error&&!['409','Duplicate'].includes(String(error.statusCode))&&!/already exists|duplicate/i.test(error.message))throw new CatalogError('تعذر تخزين الصورة. تأكد من تهيئة مخزن الصور ومساحته.',503);
 return Response.json({url:db.storage.from('catalog-media').getPublicUrl(path).data.publicUrl,bytes:bytes.length,deduplicated:!!error},{headers:{'Cache-Control':'no-store'}});
}catch(e){return catalogResponseError(e);}}
export async function GET(r:NextRequest){try{
 await requireCatalogActor(r);const {data,error}=await catalogClient().storage.from('catalog-media').list('optimized',{limit:1000});
 if(error)return Response.json({ready:false,bytes:0,count:0},{headers:{'Cache-Control':'no-store'}});
 return Response.json({ready:true,bytes:(data||[]).reduce((s,x)=>s+Number(x.metadata?.size||0),0),count:data?.length||0,limited:data?.length===1000},{headers:{'Cache-Control':'no-store'}});
}catch(e){return catalogResponseError(e);}}

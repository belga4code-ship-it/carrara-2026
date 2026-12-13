import {type NextRequest} from 'next/server';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {catalogActor,catalogSeed,catalogState,publishedCatalog,catalogResponseError,CatalogError} from '@/lib/catalog-server';
import {publicCatalog} from '@/lib/catalog-model';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){try{
 const preview=request.nextUrl.searchParams.has('preview');if(preview&&!await catalogActor(request))throw new CatalogError('المعاينة تتطلب تسجيل دخول الإدارة',401);
 const state=preview?await catalogState():await publishedCatalog();const document=preview?((state as Awaited<ReturnType<typeof catalogState>>)?.draft||catalogSeed):(state?.published||catalogSeed);
 const payload=publicCatalog(document);const json=JSON.stringify(payload).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 let html=await readFile(path.join(process.cwd(),'data/catalog-template.html'),'utf8');
 html=html.replace('CATALOG_DATA_PLACEHOLDER',()=>json);
 // Display-only rotation preserves the original media and shared catalog data.
 html=html.replace('</body>','<script src="/catalog-landscape.js?v=20261213-1" defer></script></body>');
 if(preview)html=html.replace('<body>','<body><div style="position:fixed;z-index:99999;bottom:0;inset-inline:0;background:#ad7115;color:white;padding:10px;text-align:center;font:14px Tahoma">معاينة مسودة الإدارة — غير منشورة للزبائن</div>');
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Vary':'Cookie','X-Catalog-Version':String(state?(preview?(state as NonNullable<Awaited<ReturnType<typeof catalogState>>>).version:state.published_version):'seed'),...(preview?{'X-Robots-Tag':'noindex,nofollow'}:{})}});
}catch(e){return catalogResponseError(e);}}

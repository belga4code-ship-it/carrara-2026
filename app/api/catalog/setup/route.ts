import {type NextRequest} from 'next/server';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {requireCatalogActor,catalogResponseError,CatalogError} from '@/lib/catalog-server';
export async function GET(r:NextRequest){try{const actor=await requireCatalogActor(r);if(actor.role!=='admin')throw new CatalogError('للمدير فقط',403);const files=['20261213_catalog_cms.sql','20261213134956_catalog_hr_access.sql'];const sql=(await Promise.all(files.map(file=>readFile(path.join(process.cwd(),'supabase/migrations',file),'utf8')))).join('\n\n');return new Response(sql,{headers:{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="catalog-cms-setup.sql"','Cache-Control':'no-store'}});}catch(e){return catalogResponseError(e);}}

import {type NextRequest} from 'next/server';
import {requireCatalogActor,requireOrigin,catalogClient,hrClient,CATALOG_HR_COOKIE,catalogResponseError,CatalogError} from '@/lib/catalog-server';
export async function GET(r:NextRequest){try{
 const actor=await requireCatalogActor(r);if(actor.role!=='admin')throw new CatalogError('للمدير فقط',403);
 if(r.nextUrl.searchParams.get('source')==='hr'){
  const token=r.cookies.get(CATALOG_HR_COOKIE)?.value;if(!token)throw new CatalogError('ادخل بحساب إدارة HR لعرض حسابات الموظفين',403);
  const {data:profiles,error}=await hrClient(token).from('profiles').select('id,full_name,username,role,user_roles').order('full_name');if(error)throw new CatalogError('تعذر قراءة حسابات HR',503);
  const {data:grants,error:grantError}=await catalogClient().from('catalog_hr_access').select('*');if(grantError)throw new CatalogError('تعذر قراءة الصلاحيات',503);
  return Response.json({users:(profiles||[]).map(p=>{const grant=grants?.find(x=>x.user_id===p.id);return {user_id:p.id,display_name:p.full_name,username:p.username,role:grant?.role||((p.role==='admin'||p.user_roles?.includes('admin'))?'admin':null),active:grant?grant.active:(p.role==='admin'||p.user_roles?.includes('admin')),provider:'hr'};})},{headers:{'Cache-Control':'no-store'}});
 }
 const {data,error}=await catalogClient().from('catalog_admin_users').select('*');if(error)throw new CatalogError('أكمل تهيئة قاعدة البيانات أولًا',503);return Response.json({users:data},{headers:{'Cache-Control':'no-store'}});
}catch(e){return catalogResponseError(e);}}
export async function POST(r:NextRequest){try{
 requireOrigin(r);const actor=await requireCatalogActor(r);if(actor.role!=='admin')throw new CatalogError('إدارة المستخدمين للمدير فقط',403);
 const body=await r.json();const db=catalogClient();
 if(!['editor','publisher','admin'].includes(body.role))throw new CatalogError('الصلاحية غير صالحة');
 if(body.provider==='hr'){
  const token=r.cookies.get(CATALOG_HR_COOKIE)?.value;if(!token)throw new CatalogError('إدارة حسابات HR تتطلب الدخول بحساب HR',403);
  if(actor.id==='hr:'+body.user_id&&(body.active===false||body.role!=='admin'))throw new CatalogError('لا يمكنك تعطيل حسابك أو خفض صلاحيتك');
  const {data:profile}=await hrClient(token).from('profiles').select('id,full_name').eq('id',body.user_id).maybeSingle();if(!profile)throw new CatalogError('حساب HR غير موجود أو لا تملك صلاحية إدارته',403);
  const {error}=await db.from('catalog_hr_access').upsert({user_id:profile.id,display_name:profile.full_name,role:body.role,active:body.active!==false});if(error)throw new CatalogError('تعذر حفظ صلاحية الكتالوج',503);
  return Response.json({ok:true});
 }
 if(body.user_id){
  if(body.user_id===actor.id&&(body.active===false||body.role!=='admin'))throw new CatalogError('لا يمكنك تعطيل حسابك أو خفض صلاحيتك');
  const {error}=await db.from('catalog_admin_users').update({role:body.role,active:body.active!==false}).eq('user_id',body.user_id);if(error)throw error;
 }else{
  if(typeof body.email!=='string'||!/^\S+@\S+\.\S+$/.test(body.email)||typeof body.name!=='string'||body.name.length<2||typeof body.password!=='string'||body.password.length<12)throw new CatalogError('أدخل اسمًا وبريدًا صالحًا وكلمة مرور لا تقل عن 12 حرفًا');
  const {data,error}=await db.auth.admin.createUser({email:body.email,password:body.password,email_confirm:true});if(error)throw new CatalogError('تعذر إنشاء الحساب. قد يكون البريد مستخدمًا.');
  const {error:roleError}=await db.from('catalog_admin_users').insert({user_id:data.user.id,display_name:body.name.slice(0,100),role:body.role});if(roleError){await db.auth.admin.deleteUser(data.user.id);throw new CatalogError('تعذر حفظ صلاحية الحساب',503);}
 }
 return Response.json({ok:true});
}catch(e){return catalogResponseError(e);}}

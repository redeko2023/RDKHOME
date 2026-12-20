import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';
import seed from '../../data/seed.json' with {type:'json'};
import {handle} from '../../src/lib/shop.mjs';

export default async (request, context) => {
 const store=getStore({name:'rdk-preview-v1',consistency:'strong'});
 const media=getStore({name:'rdk-preview-media-v1',consistency:'strong'});
 const sessions=getStore({name:'rdk-preview-sessions-v1',consistency:'strong'});
 let etag=null;
 const read=async key=>sessions.get(key,{type:'json'});
 const hash=x=>createHash('sha256').update(String(x)).digest('hex');
 const storage={
  async load(){const current=await store.getWithMetadata('catalog',{type:'json'});etag=current?.etag??null;return current?.data??structuredClone(seed)},
  async save(data){const result=await store.setJSON('catalog',data,etag?{onlyIfMatch:etag}:{onlyIfNew:true});if(result?.modified===false)throw new Error('CATALOG_CONFLICT');const check=await store.get('catalog',{type:'json',consistency:'strong'});if(JSON.stringify(check)!==JSON.stringify(data))throw new Error('CATALOG_VERIFY_FAILED')},
  putMedia: (key,bytes,type)=>media.set(key,bytes.buffer,{metadata:{type},onlyIfNew:true}),
  getSession: sid=>read('session/'+sid),
  setSession: (sid,s)=>sessions.setJSON('session/'+sid,s),
  deleteSession: sid=>sessions.delete('session/'+sid),
  getAttempts: key=>read('attempt/'+hash(context.ip||key)),
  setAttempts: (key,a)=>sessions.setJSON('attempt/'+hash(context.ip||key),a),
  deleteAttempts: key=>sessions.delete('attempt/'+hash(context.ip||key))
 };
 try{
  const pathname=new URL(request.url).pathname;
  if(pathname.startsWith('/media/')){
   const key=pathname.slice(7),types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'};
   if(!/^[a-f0-9]{64}\.(jpg|png|webp|mp4|webm)$/.test(key)||!['GET','HEAD'].includes(request.method))return new Response('Not found',{status:404});
   const d=await storage.load(),sid=(request.headers.get('cookie')||'').match(/(?:^|;\s*)rdk_sid=([a-f0-9]{64})(?:;|$)/)?.[1],session=sid?await storage.getSession(sid):null;
   const admin=session?.admin&&session.expires>Date.now();
   const products=admin?[...d.products,...Object.values(d.productDrafts||{})]:d.products.filter(p=>p.status==='live'||p.status==='soon');
   if(!products.some(p=>p.image===pathname||p.gallery?.includes(pathname)))return new Response('Not found',{status:404});
   const item=await media.get(key,{type:'arrayBuffer'});
   if(!item)return new Response('Not found',{status:404});
   return new Response(request.method==='HEAD'?null:item,{headers:{'Content-Type':types[key.split('.').pop()],'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
  }
  const result=await handle(request,storage);
  result.headers.set('X-Robots-Tag','noindex, nofollow');
  return result;
 }catch(error){
  console.error('RDK preview:',error.message);
  return new Response(error.message==='CATALOG_CONFLICT'?'Дані змінилися. Оновіть сторінку і повторіть.':error.message==='CATALOG_VERIFY_FAILED'?'Запис не підтверджено сховищем. Зверніться до адміністратора.':'Тимчасова помилка тестового магазину.',{status:error.message==='CATALOG_CONFLICT'?409:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});
 }
};
export const config={preferStatic:false,path:['/','/catalog','/business','/cart','/checkout','/cart/*','/business/*','/admin','/admin/*','/products/*','/aromas/*','/collections/*','/candles','/diffusers','/room-sprays','/sachets','/sitemap.xml','/robots.txt','/media/*']};

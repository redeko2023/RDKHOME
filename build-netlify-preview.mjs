import fs from 'node:fs/promises';
import {handle} from './src/lib/shop.mjs';
const out='netlify-preview-dist';
await fs.rm(out,{recursive:true,force:true});
await fs.cp('public',out,{recursive:true});
// All HTML routes are dynamic; do not publish old seed-based HTML snapshots.
const smoke=await handle(new Request('https://example.invalid/'));
const homepage=await smoke.text();
const homeOrder=['id="home"','id="products"','id="gifts"','id="aromas"','id="collections"','id="about"','id="business"'].map(x=>homepage.indexOf(x));
if(!smoke.ok||homeOrder.some((x,i)=>x<0||(i>0&&x<=homeOrder[i-1]))||homepage.includes('class="wrap premium-signature"'))throw Error('RDK premium homepage order smoke test failed');
const candles=await handle(new Request('https://example.invalid/candles'));
if(!candles.ok||!(await candles.text()).includes('Signature Collection'))throw Error('Candle collection smoke test failed');
console.log('RDK renderer smoke test passed; static assets copied.');

const data=JSON.parse(await fs.readFile('data/seed.json','utf8'));
const sessions=new Map(), attempts=new Map();
let saved=structuredClone(data);
const storage={load:async()=>structuredClone(saved),save:async d=>{saved=structuredClone(d)},getSession:async k=>structuredClone(sessions.get(k)),setSession:async(k,v)=>sessions.set(k,structuredClone(v)),deleteSession:async k=>sessions.delete(k),getAttempts:async k=>attempts.get(k),setAttempts:async(k,v)=>attempts.set(k,v),deleteAttempts:async k=>attempts.delete(k)};
const old=process.env.RDK_ADMIN_PASSWORD,oldLogin=process.env.ADMIN_LOGIN;
process.env.RDK_ADMIN_PASSWORD='build-test-only-credential';
process.env.ADMIN_LOGIN='build-test';
try{
 let cookie='';
 const request=async(route,fields)=>{const r=await handle(new Request('https://example.invalid'+route,{method:fields?'POST':'GET',headers:cookie?{cookie}:{},...(fields?{body:new URLSearchParams(fields)}:{})}),storage);cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie;return r};
 const csrf=async route=>{const r=await request(route);if(!r.ok)throw Error('Admin test GET '+r.status);return (await r.text()).match(/name="csrf" value="([^"]+)"/)?.[1]};
 let t=await csrf('/admin');
 let r=await request('/admin/login',{csrf:t,login:'build-test',password:'build-test-only-credential'});
 if(r.status!==303)throw Error('Admin login smoke test '+r.status);
 const p=data.products[0],route='/admin/product/'+encodeURIComponent(p.id);
 t=await csrf(route);
 const fields={...p,original:p.id,csrf:t,price:'790',stock:'10',status:'live'};
 r=await request('/admin/save-product',{...fields,intent:'save'});
 if(r.status!==303||saved.productDrafts[p.id].price!==790||saved.products[0].price!==p.price)throw Error('Draft persistence smoke test '+r.status);
 t=await csrf(route);
 r=await request('/admin/save-product',{...fields,csrf:t,intent:'publish'});
 if(r.status!==303||saved.products[0].price!==790||saved.products[0].stock!==10||saved.productDrafts[p.id])throw Error('Publish smoke test '+r.status);
 r=await request('/products/'+p.slug);
 const detail=await r.text();
 if(!r.ok||!detail.includes('790')||!detail.includes('premium-product-info')||!detail.includes('rdk-gallery')||!detail.includes('premium-sizes')||!detail.includes('200 г')||!detail.includes('300 г')||!detail.includes('premium-story')||!detail.includes('Додати в кошик'))throw Error('Premium published product smoke test');
 console.log('Admin login, draft, publish and product rendering smoke tests passed (isolated mock storage).');
}finally{if(old===undefined)delete process.env.RDK_ADMIN_PASSWORD;else process.env.RDK_ADMIN_PASSWORD=old;if(oldLogin===undefined)delete process.env.ADMIN_LOGIN;else process.env.ADMIN_LOGIN=oldLogin;}

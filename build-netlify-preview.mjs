import fs from 'node:fs/promises';
import path from 'node:path';
import {handle} from './src/lib/shop.mjs';
const seed=JSON.parse(await fs.readFile('data/seed.json','utf8'));
const base=process.env.URL||'https://sunny-eclair-20b4d0.netlify.app';
const out='netlify-preview-dist';
await fs.rm(out,{recursive:true,force:true});
await fs.cp('public',out,{recursive:true});
const routes=['/','/catalog','/business','/cart',...Object.keys(seed.categories).map(x=>'/'+x),...Object.keys(seed.collections).map(x=>'/collections/'+x),...seed.aromas.map(x=>'/aromas/'+x.slug),...seed.products.map(x=>'/products/'+x.slug)];
for(const route of routes){
 const response=await handle(new Request(new URL(route,base)));
 if(!response.ok) throw Error(route+' '+response.status);
 let html=await response.text();
 html=html.replace(/<form method="post"[\s\S]*?<\/form>/gi,'<p class="notice">Функція доступна після запуску магазину.</p>');
 html=html.replace(/<form method="get"[\s\S]*?<\/form>/gi,'');
 html=html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
 const target=path.join(out,route.slice(1),'index.html');
 await fs.mkdir(path.dirname(target),{recursive:true});
 await fs.writeFile(target,html);
}
await fs.writeFile(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Generated '+routes.length+' preview pages.');

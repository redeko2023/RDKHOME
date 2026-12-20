import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {handle} from './src/lib/shop.mjs';
const port=Number(process.env.PORT||4321),host=process.env.HOST||'127.0.0.1';
http.createServer(async(req,res)=>{try{const url=new URL(req.url,`http://${host}:${port}`);if(url.pathname==='/style.css'||/^\/images\/[a-zA-Z0-9_.-]+$/.test(url.pathname)){const file=path.join(process.cwd(),'public',url.pathname);if(!fs.existsSync(file)){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':url.pathname.endsWith('.css')?'text/css; charset=utf-8':'image/webp'});fs.createReadStream(file).pipe(res);return}const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>100000){res.writeHead(413).end();return}chunks.push(c)}const r=await handle(new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch(e){console.error(e);res.writeHead(500).end('Internal server error')}}).listen(port,host,()=>console.log(`RDK HOME: http://${host}:${port}`));

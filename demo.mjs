import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));process.chdir(dir);
const dataFile=path.join(dir,'data/demo-store.json');
if(!fs.existsSync(dataFile)){
 const d=JSON.parse(fs.readFileSync('data/seed.json','utf8'));
 const q=d.products.find(p=>p.id==='SIG-01-1-300');
 Object.assign(q,{price:790,stock:10,status:'live'});
 fs.writeFileSync(dataFile,JSON.stringify(d,null,2),{mode:0o600});
}
const port=Number(process.env.PORT||4321),url='http://127.0.0.1:'+port;
const password=randomBytes(9).toString('hex');
console.log('\nRDK HOME — тестовий запуск\nМагазин: '+url+'\nАдмінка: '+url+'/admin\nЛогін: admin\nПароль: '+password+'\n\nЦіна 790 грн і 10 шт. умовні. Використовуйте лише вигадані контактні дані.\nДля зупинки натисніть Ctrl+C.\n');
const child=spawn(process.execPath,['server.mjs'],{stdio:'inherit',env:{...process.env,HOST:'127.0.0.1',PORT:String(port),PUBLIC_SITE_URL:url,RDK_DATA_FILE:dataFile,RDK_DEMO:'1',ADMIN_LOGIN:'admin',ADMIN_PASSWORD:password}});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??0));
if(process.platform==='darwin'){
 for(let i=0;i<30;i++){await new Promise(r=>setTimeout(r,150));try{const r=await fetch(url);if(r.ok){spawn('open',[url],{stdio:'ignore'});spawn('open',[url+'/admin'],{stdio:'ignore'});break}}catch{}}
}

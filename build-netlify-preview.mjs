import fs from 'node:fs/promises';
import {handle} from './src/lib/shop.mjs';
const out='netlify-preview-dist';
await fs.rm(out,{recursive:true,force:true});
await fs.cp('public',out,{recursive:true});
// All HTML routes are dynamic; do not publish old seed-based HTML snapshots.
const smoke=await handle(new Request('https://example.invalid/'));
if(!smoke.ok||!(await smoke.text()).includes('RDK'))throw Error('RDK renderer smoke test failed');
console.log('RDK renderer smoke test passed; static assets copied.');

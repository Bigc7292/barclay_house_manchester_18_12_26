// Development-only loopback server. Vercel delivery MUST be SSO-protected; never expose this server externally.
import http from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../public/',import.meta.url)), routes=new Set(['/','/index.html','/catalogue.json','/catalogue.mjs','/catalogue-policy.mjs','/styles.css']);
const mime={'.html':'text/html','.mjs':'text/javascript','.json':'application/json','.css':'text/css'};
const csp="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";
export const server=()=>http.createServer(async(req,res)=>{
 const h={'cache-control':'no-store','content-security-policy':csp,'x-content-type-options':'nosniff','referrer-policy':'no-referrer'};
 if(!['GET','HEAD'].includes(req.method)||!(/^(?:127\.0\.0\.1|localhost)(?::[0-9]+)?$/).test(req.headers.host??'')){res.writeHead(403,h);return res.end()}
 let u;try{u=new URL(req.url,'http://127.0.0.1');}catch{res.writeHead(400,h);return res.end()}
 if(u.search||!routes.has(u.pathname)||req.url.includes('%')){res.writeHead(404,h);return res.end()}
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
 try{const b=await fs.readFile(path.join(root,file));res.writeHead(200,{...h,'content-type':mime[path.extname(file)],'content-length':b.length});res.end(req.method==='HEAD'?undefined:b)}catch{res.writeHead(404,h);res.end()}
});
if(process.argv[1]===fileURLToPath(import.meta.url))server().listen(8765,'127.0.0.1',()=>console.log('Private review catalogue loopback'));

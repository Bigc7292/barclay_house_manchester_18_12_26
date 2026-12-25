import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const [dist,publicRoot,portArg='5496']=process.argv.slice(2);
if(!dist||!publicRoot)throw Error('usage: node scripts/standalone-walk-qa-server.mjs DIST EXACT_PUBLIC PORT');
const roots=[fs.realpathSync(dist),fs.realpathSync(publicRoot)];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.wasm':'application/wasm','.bin':'application/octet-stream','.hdr':'application/octet-stream'};
const srv=http.createServer((req,res)=>{
 try{
 const rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).replace(/^\/+/, '')||'index.html';
 if(rel.split(/[\\/]/).includes('..')||rel.includes('\0'))throw Error('Invalid path');
 let match;
 for(const root of roots){const candidate=path.resolve(root,rel);if(!candidate.startsWith(root+path.sep))continue;if(fs.existsSync(candidate)&&fs.statSync(candidate).isFile()){const real=fs.realpathSync(candidate);if(real.startsWith(root+path.sep)){match=real;break;}}}
 if(!match){res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(match).toLowerCase()]??'application/octet-stream','Content-Length':fs.statSync(match).size,'Cache-Control':'no-store'});
 if(req.method==='HEAD')res.end();else fs.createReadStream(match).on('error',()=>res.destroy()).pipe(res);
 }catch{res.writeHead(400);res.end('Invalid path');}
});
srv.listen(Number(portArg),'127.0.0.1',()=>console.log('Private localhost QA fixture ready',portArg));

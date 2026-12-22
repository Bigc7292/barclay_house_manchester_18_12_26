import type {Plugin} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const scope = '/__g13-local-neural/';
const splatScope = '/__g13-local-gaussian/';
const plySha='0f57e94da3dba75060fb5ab77d493e240e97e8bed567a738b4ca77e822b51909';
const csp="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' blob:; frame-src 'self'; frame-ancestors 'self'; object-src 'none'";
export function localG13NeuralServe():Plugin {
  return {
    name:'local-g13-neural-loopback-only',
    apply:'serve',
    configureServer(server) {
      const source=process.env.G13_LOCAL_NEURAL_DIR;
      if(!source)return;
      const base=fs.realpathSync(source);
      const splatSource=process.env.G13_LOCAL_GAUSSIAN_DIR, plySource=process.env.G13_LOCAL_GAUSSIAN_PLY;
      const splatBase=splatSource?fs.realpathSync(splatSource):null;
      const ply=plySource?fs.realpathSync(plySource):null;
      const three=fs.realpathSync(path.resolve(process.cwd(),'node_modules/three'));
      // Verify immutable local point payload before serving any splats.
      const splatReady=Boolean(splatBase&&ply&&createHash('sha256').update(fs.readFileSync(ply)).digest('hex')===plySha);
      server.middlewares.use((req,res,next)=>{
        const host=String(req.headers.host??'').split(':')[0];
        if(host!=='127.0.0.1' && host!=='localhost'){res.statusCode=403;res.end('Loopback preview only');return;}
        res.setHeader('Content-Security-Policy',csp);
        const u=new URL(req.url??'/','http://127.0.0.1');
        if(!u.pathname.startsWith(scope)&&!u.pathname.startsWith(splatScope))return next();
        if(!['GET','HEAD'].includes(req.method??'')){res.statusCode=405;res.end();return;}
        try {
          let f:string, content:Buffer|string|null=null, mime:string;
          if(u.pathname.startsWith(scope)){
            const file=u.pathname.slice(scope.length);
            if(!/^(interactive-nerf\.html|heldout-review\.html|c\d+-a[02]-(before|nerf|truth)\.png)$/.test(file))throw Error('scope');
            f=path.join(base,file);mime=file.endsWith('.html')?'text/html; charset=utf-8':'image/png';
          }else{
            if(!splatReady||!splatBase||!ply)throw Error('unavailable');
            const file=u.pathname.slice(splatScope.length);
            if(file==='index.html'){
              f=path.join(splatBase,file);
              // Rebase ONLY agreed local asset paths, so the iframe uses this origin not port 5372.
              content=fs.readFileSync(f,'utf8').replaceAll('"/three/','"'+splatScope+'three/').replaceAll("'/three/","'"+splatScope+'three/').replaceAll("'/cameras.json'","'"+splatScope+"cameras.json'").replaceAll("'/initializer.ply'","'"+splatScope+"initializer.ply'");
              mime='text/html; charset=utf-8';
            }else if(file==='cameras.json'){f=path.join(splatBase,file);mime='application/json';}
            else if(file==='initializer.ply'){f=ply;mime='application/octet-stream';}
            else if(/^three\/(build|examples\/jsm)\/[a-zA-Z0-9_./-]+\.js$/.test(file)){
              f=fs.realpathSync(path.resolve(three,file.slice(6)));
              if(!f.startsWith(three+path.sep)||path.extname(f)!=='.js')throw Error('scope');
              mime='application/javascript; charset=utf-8';
            }else throw Error('scope');
          }
          if(!fs.statSync(f).isFile())throw Error('missing');
          res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',mime);res.setHeader('X-Content-Type-Options','nosniff');
          if(req.method==='HEAD'){res.setHeader('Content-Length',content!==null?Buffer.byteLength(content):fs.statSync(f).size);res.end();return;}
          if(content!==null)res.end(content);else fs.createReadStream(f).pipe(res);
        } catch {res.statusCode=404;res.end('Local proof missing or unavailable');}
      });
    },
    transformIndexHtml(html){
      if(!process.env.G13_LOCAL_NEURAL_DIR)return html;
      return html.replace(/<link\b[^>]*https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/gs,'');
    }
  };
}

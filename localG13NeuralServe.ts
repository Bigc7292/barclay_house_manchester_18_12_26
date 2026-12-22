import type {Plugin} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
const scope = '/__g13-local-neural/';
export function localG13NeuralServe():Plugin {
  return {
    name:'local-g13-neural-loopback-only',
    apply:'serve',
    configureServer(server) {
      const source=process.env.G13_LOCAL_NEURAL_DIR;
      if(!source)return;
      const base=fs.realpathSync(source);
      server.middlewares.use((req,res,next)=>{
        const host=String(req.headers.host??'').split(':')[0];
        if(host!=='127.0.0.1' && host!=='localhost'){res.statusCode=403;res.end('Loopback preview only');return;}
        // Do not let this temporary local proof contact Maps or third-party resources.
        res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; worker-src 'self' blob:; connect-src 'self' blob:; frame-src 'self'; frame-ancestors 'self'; object-src 'none'");
        const u=new URL(req.url??'/','http://127.0.0.1');
        if(!u.pathname.startsWith(scope))return next();
        const file=u.pathname.slice(scope.length);
        if(!/^(interactive-nerf\.html|heldout-review\.html|c\d+-a[02]-(before|nerf|truth)\.png)$/.test(file)){res.statusCode=404;res.end('Not a neural proof page');return;}
        const f=path.join(base,file);
        if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;res.end('Local proof missing');return;}
        res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'image/png');
        res.end(fs.readFileSync(f));
      });
    },
    transformIndexHtml(html){
      if(!process.env.G13_LOCAL_NEURAL_DIR)return html;
      return html.replace(/<link\b[^>]*https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/gs,'');
    }
  };
}

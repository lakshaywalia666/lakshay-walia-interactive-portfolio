import http from 'node:http';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const [root,port]=process.argv.slice(2);
const client=path.resolve(root,'dist/client');
const {default: render}=await import(pathToFileURL(path.resolve(root,'dist/server/index.js')));
const types={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
http.createServer(async(req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
    const url=new URL(req.url,'http://127.0.0.1:'+port);
    const file=path.resolve(client,'.'+decodeURIComponent(url.pathname));
    if(file.startsWith(client+path.sep) && (await stat(file).catch(()=>null))?.isFile()){
      res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
      return res.end(await readFile(file));
    }
    const page=await render(new Request(url,{headers:req.headers}));
    res.writeHead(page.status,Object.fromEntries(page.headers));
    res.end(Buffer.from(await page.arrayBuffer()));
  } catch {res.writeHead(500);res.end('Unable to render this portal route.');}
}).listen(Number(port),'127.0.0.1');

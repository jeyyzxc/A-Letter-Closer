// Loopback-only screening room. Only the film, player and its assets are served.
import http from 'node:http';
import {readFileSync, statSync,createReadStream,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
const port=4198;
const origin='http://127.0.0.1:'+port;
const files={
  '/':['../Preview.html','text/html; charset=utf-8'],
  '/Preview.html':['../Preview.html','text/html; charset=utf-8'],
  '/A Letter Closer.mp4':['../A Letter Closer.mp4','video/mp4'],
  '/Cover.jpg':['../Cover.jpg','image/jpeg'],
  '/logo.svg':['../../public/favicon.svg','image/svg+xml'],
  '/display.woff2':['../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2','font/woff2'],
  '/sans.woff2':['../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2','font/woff2']
};
function launch(){
 if(process.argv.includes('--open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',origin],{windowsHide:true});
}
const server=http.createServer((q,r)=>{
 if(q.headers.host!=='127.0.0.1:'+port||!['GET','HEAD'].includes(q.method)){r.writeHead(403);return r.end()}
 let path;
 try{path=decodeURIComponent(q.url.split('?')[0])}catch{r.writeHead(400);return r.end()}
 if(!Object.hasOwn(files,path)){r.writeHead(404);return r.end()}
 const [ref,mime]=files[path],file=fileURLToPath(new URL(ref,import.meta.url));
 if(!existsSync(file)){r.writeHead(404);return r.end()}
 const size=statSync(file).size;
 const range=/^bytes=(\d+)-(\d*)$/.exec(q.headers.range||'');
 const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(size-1,Number(range[2])):size-1;
 if(start>end){r.writeHead(416,{'Content-Range':'bytes */'+size});return r.end()}
 r.writeHead(range?206:200,{'Content-Type':mime,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache','Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff',...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})});
 if(q.method==='HEAD')return r.end();
 const stream=createReadStream(file,{start,end});r.on('close',()=>stream.destroy());stream.pipe(r);
});
server.on('error',async e=>{
 if(e.code==='EADDRINUSE'&&process.argv.includes('--open')){
   const response=await fetch(origin);if((await response.text()).includes('A Letter Closer | Film')){launch();return}
 } throw e;
});
server.listen(port,'127.0.0.1',()=>{console.log(origin);launch()});


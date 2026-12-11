"""Serve only a project's browser assets or its explicitly selected captures."""
from functools import partial
from html import escape
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import http.client
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit,unquote
from apps import BASE,SOURCES,LOCAL

p=next(p for p in json.loads((BASE/"projects.json").read_text(encoding="utf8")) if p["slug"]==sys.argv[1])
project=SOURCES/p["slug"]; root=(project/p["root"]).resolve()
recordings={
 "TV-APP":[(f,root/f) for f in ("lw-tv-3d-home.png","lw-tv-3d-settings.png","lw-tv-3d-inputs.png","lw-tv-motion.mp4")],
}
class Handler(SimpleHTTPRequestHandler):
    def list_directory(self,path): self.send_error(404)
    def content(self,body,kind):
        self.send_response(200);self.send_header("Content-Type",kind);self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
    def proxy_forge(self):
        if urlsplit(self.path).path not in ("/api/v1/snapshot","/api/v1/simulations"):
            return self.send_error(404)
        length=int(self.headers.get("Content-Length",0))
        if length>65536:return self.send_error(413)
        conn=http.client.HTTPConnection(LOCAL,8080,timeout=8)
        try:
            conn.request(self.command,self.path,self.rfile.read(length) if length else None,{"Content-Type":"application/json"})
            r=conn.getresponse();self.send_response(r.status);self.send_header("Content-Type","application/json");self.end_headers();self.wfile.write(r.read())
        finally:conn.close()
    def do_POST(self):
        if p['engine']=="forge":return self.proxy_forge()
        self.send_error(405)
    def do_GET(self):
        path=unquote(urlsplit(self.path).path)
        if p['engine']=="forge" and path.startswith("/api/"):return self.proxy_forge()
        if p["slug"]=="TV-APP" and path=="/interface.html":
            return self.content((project/"previews/lw-tv-ui-upgrade.html").read_bytes(),"text/html; charset=utf-8")
        if p['engine'] in {"brief","screens"}:
            files=dict(recordings.get(p['slug'],[]))
            if path.lstrip("/") in files:
                f=files[path.lstrip("/")];return self.content(f.read_bytes(),self.guess_type(str(f)))
            if path!="/":return self.send_error(404)
            if p['engine']=="brief":
                inner="<pre>"+escape((project/"README.md").read_text(encoding="utf8"))+"</pre>"
            else:
                inner="".join(('<video controls preload="none" src="/'+name+'"></video>' if name.endswith(".mp4") else '<a href="/'+name+'"><img src="/'+name+'" alt="'+escape(Path(name).stem.replace("-"," "))+'"></a>') for name in files)
            html='<meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+escape(p['name'])+'</title><style>body{max-width:1100px;margin:36px auto;padding:0 20px;background:#101a21;color:#f2f5ec;font:16px/1.6 system-ui}img,video{display:block;width:100%;height:auto;margin:20px 0}pre{white-space:pre-wrap}</style><h1>'+escape(p['name'])+'</h1><p>'+escape(p['description'])+'</p>'+inner
            return self.content(html.encode(),"text/html; charset=utf-8")
        if any(x.startswith(".") for x in path.split("/") if x and x!=".well-known") or not Path(self.translate_path(path)).resolve().is_relative_to(root):return self.send_error(404)
        if p["slug"]=="calmspace-focus-toolkit" and path.split("/")[1] not in ("","tools","assets","sw.js","index.html","manifest.webmanifest"):return self.send_error(404)
        super().do_GET()
ThreadingHTTPServer((LOCAL,p["port"]),partial(Handler,directory=str(root))).serve_forever()

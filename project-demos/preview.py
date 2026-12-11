"""Local review library. Child applications start only when selected."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
import json
import sys
import secrets
import threading
from apps import BASE, LOCAL, STATE, launch, close

library=BASE/"library"
projects=json.loads((BASE/"projects.json").read_text(encoding="utf8"))
by_slug={p['slug']:p for p in projects}
class Handler(SimpleHTTPRequestHandler):
    def list_directory(self,path): self.send_error(404)
    def do_POST(self):
        if self.path!="/stop" or not secrets.compare_digest(self.headers.get("X-Demo-Stop",""),stop_token):
            return self.send_error(403)
        self.send_response(204);self.end_headers()
        threading.Thread(target=self.server.shutdown,daemon=True).start()
    def do_GET(self):
        path=urlsplit(self.path).path
        if self.headers.get("Host") not in ("localhost:18400","127.0.0.1:18400"):
            return self.send_error(403)
        if path=="/projects.json":
            rows=[]
            for p in projects:
                image="covers/"+p["slug"]+".jpg"
                rows.append({**p,**({"cover":image} if (library/image).is_file() else {})})
            body=json.dumps(rows).encode()
            self.send_response(200);self.send_header("Content-Type","application/json");self.send_header("Cache-Control","no-store");self.end_headers();self.wfile.write(body);return
        if path.startswith("/open/"):
            p=by_slug.get(path.removeprefix("/open/"))
            if not p or p['engine']=='empty':return self.send_error(404)
            if self.headers.get("Sec-Fetch-Site")=="cross-site":return self.send_error(403)
            view=parse_qs(urlsplit(self.path).query).get("view",[None])[0]
            target=p
            if view is not None:
                if not view.isdigit() or int(view)>=len(p.get("views",[])):return self.send_error(404)
                target=p["views"][int(view)]
            try:
                if p["engine"]=="forge" and target is not p:
                    from databases import storefront
                    from apps import lock
                    with lock: storefront(p)
                else: launch(p)
            except Exception as exc:
                print(f"{p['name']}: {exc}",file=sys.stderr,flush=True);return self.send_error(503,"Demo could not start. See the local runtime log.")
            self.send_response(302);self.send_header("Location",f"http://{LOCAL}:{target['port']}{target['path']}");self.end_headers();return
        super().do_GET()
if __name__=="__main__":
    stop_token=secrets.token_hex(32)
    (STATE/"stop.key").write_text(stop_token,encoding="ascii")
    try:ThreadingHTTPServer((LOCAL,18400),partial(Handler,directory=str(library))).serve_forever()
    finally:close()

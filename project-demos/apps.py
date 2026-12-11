"""Local-only launch adapters for the copied applications."""
import atexit
import base64
import json
import os
import secrets
import shutil
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

BASE = Path(__file__).resolve().parent
SOURCES = BASE / "sources"
RUNTIME = BASE.parent / "runtime/demo-workbench"
STATE = RUNTIME / "state"
STATE.mkdir(parents=True, exist_ok=True)
PHP = RUNTIME / "php/php.exe"
NODE = shutil.which("node")
LOCAL = "127.0.0.1"
children = {}
lock = threading.RLock()

def private_value(name):
    path = STATE / (name + ".key")
    if not path.exists():
        path.write_text(base64.b64encode(secrets.token_bytes(32)).decode(), encoding="ascii")
    return path.read_text(encoding="ascii").strip()

def environment(**extra):
    # No inherited website, cloud or database credentials.
    env = {k: v for k, v in os.environ.items() if k.upper() in
           {"PATH","SYSTEMROOT","WINDIR","COMSPEC","PATHEXT","TEMP","TMP","USERPROFILE","LOCALAPPDATA","APPDATA","NUMBER_OF_PROCESSORS"}}
    env.update(PYTHONPATH=os.pathsep.join(map(str,[RUNTIME/"pylibs",RUNTIME/"extra"])),PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1")
    env.update({k:str(v) for k,v in extra.items()})
    return env

def listening(port):
    try:
        with socket.create_connection((LOCAL,port),.22): return True
    except OSError: return False

def spawn(name, args, cwd, env, port=None):
    previous = children.get(name)
    if previous and previous.poll() is None: return
    if port and listening(port): raise RuntimeError(f"Port {port} is already occupied.")
    log = (STATE / (name+".log")).open("ab")
    try:
        process = subprocess.Popen(list(map(str,args)), cwd=cwd, env=env, stdin=subprocess.DEVNULL,
            stdout=log, stderr=subprocess.STDOUT, creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
    finally: log.close()
    children[name]=process
    if port:
        for _ in range(360):
            if process.poll() is not None: break
            if listening(port): return
            time.sleep(.12)
        raise RuntimeError(f"{name} did not start. See runtime/demo-workbench/state/{name}.log")

def run(args,cwd,env):
    with (STATE/"setup.log").open("ab") as log:
        subprocess.run(list(map(str,args)),cwd=cwd,env=env,stdout=log,stderr=log,check=True,timeout=180)

def close():
    for name,child in reversed(list(children.items())):
        if child.poll() is not None: continue
        try:
            if name == "postgres":
                run([RUNTIME/"pg-tools/package/native/bin/pg_ctl.exe","stop","-D",STATE/"postgres","-m","fast","-w","-t","10"],STATE,environment())
            elif name == "mariadb":
                run([RUNTIME/"mariadb-11.4.5-winx64/bin/mariadb-admin.exe","--no-defaults","-h127.0.0.1","-P18532","-uroot","shutdown"],STATE,environment(MYSQL_PWD=private_value("mysql-root")))
            elif name == "cloud-queue":
                with socket.create_connection((LOCAL,18538),2) as connection:
                    connection.sendall(b"SHUTDOWN NOSAVE\r\n")
                child.wait(timeout=5)
        except (OSError, subprocess.SubprocessError):
            pass
        if child.poll() is None:
            child.terminate()
        try: child.wait(timeout=5)
        except subprocess.TimeoutExpired: child.kill()
    children.clear()
atexit.register(close)

def laravel(p,root,env):
    slug=p["slug"]; db=STATE/(slug+".sqlite");db.touch(exist_ok=True)
    env.update(APP_NAME="Gem Lab Solutions" if slug=="GTSC" else "LW ERP",APP_ENV="local",APP_KEY="base64:"+private_value(slug),APP_DEBUG="false",
        APP_URL=f"http://{LOCAL}:{p['port']}",DB_CONNECTION="sqlite",DB_DATABASE=str(db),
        CACHE_STORE="file",SESSION_DRIVER="file",QUEUE_CONNECTION="sync",MAIL_MAILER="log",
        SESSION_COOKIE=slug.replace("-","_")+"_session",GTSC_DEMO="true",
        PORTFOLIO_DEMO="1",GTSC_EMAIL_LIVE="false")
    marker=STATE/(slug+".ready")
    if not marker.exists():
        run([PHP,"artisan","package:discover"],root,env)
        run([PHP,"artisan","migrate","--force","--seed"],root,env)
        if slug != "GTSC": run([PHP,BASE/"seed-erp.php"],root,env)
        marker.touch()
    router=root/"vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php"
    return [PHP,"-S",f"{LOCAL}:{p['port']}",router],root/"public"

def launch(p):
    with lock:
        slug=p['slug']; eng=p['engine'];port=p['port']
        if children.get(slug) and children[slug].poll() is None: return
        project=SOURCES/slug;root=project/p['root'];env=environment()
        url=f"http://{LOCAL}:{port}";bind=f"{LOCAL}:{port}"
        if eng in {"static","forge","retail","screens","brief"}:
            if eng=="forge":
                spawn("forge-api",[RUNTIME/"forge-api.exe"],project,env,8080)
            if eng=="retail":
                backend=project/"app/backend"
                api_env=environment(DATABASE_URL="sqlite:///"+(STATE/"retail.sqlite").as_posix(),CORS_ORIGINS=url,REDIS_REQUIRED="false",REDIS_URL="redis://127.0.0.1:18538/2")
                spawn("retail-api",[sys.executable,"-m","uvicorn","app.main:app","--port","18508","--host",LOCAL],backend,api_env,18508)
            args=[sys.executable,BASE/"serve-files.py",slug]
        elif eng=="glyphcheck": args=[PHP,"-S",bind,"-t",root]
        elif eng=="shield":
            root=BASE.parent/"public_html/projects/run/personal-network-shield"
            args=[sys.executable,"-m","http.server",str(port),"--bind",LOCAL,"--directory",root]
        elif eng=="tallyport":
            root=BASE.parent/"public_html"
            args=[PHP,"-S",bind,"-t",root,root/"projects/run/tallyport/index.php"]
        elif eng=="gold":
            args=[PHP,"-S",bind,BASE/"gold-router.php"]
        elif eng=="laravel": args,root=laravel(p,root,env)
        elif eng in {"queue","pos","argo"}:
            if eng=="queue":
                env.update(CLINIC_DATABASE=str(STATE/"queue.sqlite"),CLINIC_PUBLIC_URL=url+"/patient")
                code="import clinic_offline as m; m.init_db(); m.generate_qr()"
            elif eng=="pos":
                env.update(DATABASE_URL="sqlite:///"+(STATE/"pos.sqlite").as_posix(),PORTFOLIO_DEMO="1",DEMO_PASSWORD=private_value(slug),SECRET_KEY=private_value(slug+"-session"))
                code="import app as m; m.initialize_demo()"
            else: code="import app as m"
            args=[sys.executable,"-c",code+f"; m.app.run(host='127.0.0.1',port={port},debug=False,use_reloader=False)"]
        elif eng=="control":
            module="vajramesh" if slug.startswith("vajra") else "resilienceops"
            env["PYTHONPATH"]=str(root)+os.pathsep+env["PYTHONPATH"]
            root=project
            args=[sys.executable,"-m",module,"--database",STATE/(module+".sqlite"),"serve","--host",LOCAL,"--port",port]
        elif eng=="homelab":
            env["PORT"]=str(port);args=[NODE,"server.js"]
        elif eng=="edu":
            api_env=environment(DATABASE_URL="sqlite:///"+(STATE/"education.sqlite").as_posix(),CORS_ORIGINS=url)
            spawn("education-api",[sys.executable,"-m","uvicorn","app.main:app","--host",LOCAL,"--port","18509"],project/"backend",api_env,18509)
            env.update(NEXT_TELEMETRY_DISABLED="1",NEXT_PUBLIC_API_URL="http://127.0.0.1:18509")
            args=[NODE,"node_modules/next/dist/bin/next","start" if (root/".next/BUILD_ID").exists() else "dev","--hostname",LOCAL,"--port",port]
        elif eng=="registry":
            env.update(FIELDOPS_SECRET=private_value(slug),FIELDOPS_DATABASE=str(STATE/"registry.sqlite"),FIELDOPS_REGISTRY_ONLY="1")
            args=[sys.executable,BASE/"registry.py",root,port]
        elif eng=="titan":
            args=[NODE,BASE/"titan.mjs",root,port]
        elif eng in {"gem","journal","cloud"}:
            from databases import configure
            args=configure(p,project,root,env)
        else: raise ValueError("No executable interface in this folder.")
        spawn(slug,args,root,env,port)

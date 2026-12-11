"""Create isolated demo databases on loopback. Input schemas come from the copies."""
import os
from pathlib import Path
import subprocess
import sys
import time
from apps import BASE, RUNTIME, STATE, LOCAL, PHP, environment, private_value, run, spawn

def maria(p, project, root, env):
    tools=RUNTIME/"mariadb-11.4.5-winx64/bin"
    data=STATE/"mariadb"
    password=private_value("mysql-root")
    if not (data/"mysql").exists():
        run([tools/"mariadb-install-db.exe","--datadir="+str(data),"--password="+password,"--port=18532"],tools,env)
    spawn("mariadb",[tools/"mariadbd.exe","--no-defaults","--datadir="+str(data),"--bind-address=127.0.0.1","--port=18532","--console"],tools,env,18532)
    is_gem=p['engine']=="gem"
    name="gemlab_demo" if is_gem else "journal_demo"
    secret=private_value(name)
    sql=f"CREATE DATABASE IF NOT EXISTS {name}; CREATE USER IF NOT EXISTS '{name}'@'127.0.0.1' IDENTIFIED BY '{secret}'; GRANT ALL ON {name}.* TO '{name}'@'127.0.0.1'; USE {name};\n"
    sql+=(project/"demo/schema.sql").read_text(encoding="utf8")+"\n"
    if is_gem:
        sql+="INSERT IGNORE INTO reports VALUES ('DEMO-1001',CURRENT_DATE,'active','2.50 ct','Corundum','Sapphire','Oval','8 x 6 mm','Blue','Transparent','Demonstration record only','','','');"
    else:
        sql+="INSERT INTO journal_entries(title,category,content) SELECT 'An afternoon at the library','Journal','A fictional entry for testing the local journal.' WHERE NOT EXISTS (SELECT 1 FROM journal_entries);"
    subprocess.run([str(tools/"mariadb.exe"),"--no-defaults","-h127.0.0.1","-P18532","-uroot"],input=sql.encode(),env={**env,"MYSQL_PWD":password},check=True,capture_output=True,timeout=15)
    env.update(DB_HOST=LOCAL,DB_USER=name,DB_PASSWORD=secret,DB_NAME=name,
        GTSC_DB_HOST=LOCAL,GTSC_DB_USER=name,GTSC_DB_PASSWORD=secret,GTSC_DB_NAME=name,
        DEMO_MYSQL_PORT="18532",PORTFOLIO_DEMO="1")
    return [PHP,"-d","session.save_path="+str(STATE),"-d","session.name="+name,"-S",LOCAL+":"+str(p['port']),"-t",root]

def postgres(env):
    pg=RUNTIME/"pg-tools/package/native/bin"; data=STATE/"postgres"
    password=private_value("postgres").replace("/","x").replace("+","q").strip("=")
    if not (data/"PG_VERSION").exists():
        pw=STATE/"pg-init-password.tmp";pw.write_text(password+"\n",encoding="ascii")
        try: run([pg/"initdb.exe","-D",data,"-U","demouser","--auth=scram-sha-256","--pwfile="+str(pw),"--locale=C","-E","UTF8"],pg,env)
        finally: pw.unlink(missing_ok=True)
    spawn("postgres",[pg/"postgres.exe","-D",data,"-h",LOCAL,"-p","18533"],pg,env,18533)
    return password

def storefront(p):
    from apps import children, SOURCES
    if children.get("forge-shop") and children["forge-shop"].poll() is None: return
    root=SOURCES/p["slug"];env=environment()
    pgpass=postgres(env)
    admin_url=f"postgresql://demouser:{pgpass}@127.0.0.1:18533"
    secret=private_value("forge-shop").replace("/","k").replace("+","z").strip("=")
    init="import os,psycopg; c=psycopg.connect(os.environ['PG_OWNER'],autocommit=True); cur=c.cursor(); cur.execute('select 1 from pg_database where datname=%s',('forge_shop',)); row=cur.fetchone(); cur.execute('CREATE DATABASE forge_shop') if row is None else None; c.close()"
    run([sys.executable,"-c",init],root,{**env,"PG_OWNER":admin_url+"/postgres"})
    run([RUNTIME/"commerce-db.exe"],root,{**env,"COMMERCE_ADMIN_DATABASE_URL":admin_url+"/forge_shop","COMMERCE_APP_PASSWORD":secret})
    env.update(COMMERCE_DATABASE_URL=f"postgresql://forge_app:{secret}@127.0.0.1:18533/forge_shop",COMMERCE_LISTEN_ADDRESS="127.0.0.1:8081",COMMERCE_STOREFRONT_DIR=str(root/"apps/storefront/dist"))
    spawn("forge-shop",[RUNTIME/"commerce-api.exe"],root,env,8081)

def cloud(p, project, root, env):
    password=postgres(env)
    redis_binary="./redis-distribution/extracted/usr/bin/redis-server"
    spawn("cloud-queue",["wsl.exe","-d","Ubuntu","--cd",RUNTIME,"--",redis_binary,
        "--bind","127.0.0.1","--port","18538","--protected-mode","yes","--save","","--appendonly","no"],RUNTIME,env,18538)
    env.update(DATABASE_URL=f"postgresql://demouser:{password}@127.0.0.1:18533/postgres", REDIS_URL="redis://127.0.0.1:18538/0")
    args=[sys.executable,"-m","uvicorn","app.main:app","--host",LOCAL,"--port",str(p['port'])]
    spawn(p['slug'],args,root,env,p['port'])
    spawn("cloud-worker",[sys.executable,"worker.py"],project/"apps/worker",env)
    return args

def configure(p,project,root,env):
    return cloud(p,project,root,env) if p['engine']=="cloud" else maria(p,project,root,env)

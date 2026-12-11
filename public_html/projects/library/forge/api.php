<?php
header('Content-Type: application/json');header('Cache-Control: private, no-store');
session_name('lw_forge');session_set_cookie_params(['secure'=>true,'httponly'=>true,'samesite'=>'Lax','path'=>'/projects/library/forge/']);session_start();
$now=(int) round(microtime(true)*1000);
$_SESSION['started'] ??= $now;
$current=null;
if(($_GET['action']??'')==='simulations'){
 if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_ORIGIN']??'https://lakshaywalia.com')!=='https://lakshaywalia.com'){http_response_code(403);exit;}
 $raw=file_get_contents('php://input',false,null,0,4097);$current=json_decode($raw);
 if(strlen($raw)>4096||!is_object($current)){http_response_code(400);exit;}
 $key=$_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? bin2hex(random_bytes(16));
 if(!preg_match('/^[a-zA-Z0-9_-]{8,128}$/D',$key)){http_response_code(400);exit;}
 $current=['body'=>$current,'key'=>$key,'at'=>$now];
}
$cmd=dirname(__DIR__,4).'/.portfolio-library-20261125/forge-handler';
$proc=proc_open([$cmd],[['pipe','r'],['pipe','w'],['file','/dev/null','a']],$pipes,null,['PATH'=>'/usr/bin:/bin','GOMAXPROCS'=>'1']);
if(!is_resource($proc)){http_response_code(503);exit;}
$history=$_SESSION['events']??[];fwrite($pipes[0],json_encode(['started'=>$_SESSION['started'],'previous'=>$history,'current'=>$current]));fclose($pipes[0]);
$data=json_decode(stream_get_contents($pipes[1]),true);fclose($pipes[1]);$rc=proc_close($proc);
if($rc!==0||!isset($data['status'])){http_response_code(503);exit;}
if($current && $data['status']===201){$history[]=$current;$_SESSION['events']=$history;}
http_response_code($data['status']);echo json_encode($data['response']);

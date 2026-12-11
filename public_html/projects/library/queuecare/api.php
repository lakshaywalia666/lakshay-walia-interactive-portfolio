<?php
declare(strict_types=1);
header('Cache-Control: private, no-store');
header('Content-Type: application/json');
session_name('lw_queuecare');
session_set_cookie_params(['path'=>'/projects/library/queuecare/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
session_start(['use_strict_mode'=>true]);
function fresh_queue(): array { return ['current_token'=>0,'session_id'=>bin2hex(random_bytes(12)),'queue'=>[]]; }
$q=$_SESSION['queue']??fresh_queue(); $action=$_GET['action']??'status';
if($action==='status' && $_SERVER['REQUEST_METHOD']==='GET') { $_SESSION['queue']=$q; echo json_encode($q); exit; }
if($_SERVER['REQUEST_METHOD']!=='POST'){http_response_code(405);exit;}
if((int)($_SERVER['CONTENT_LENGTH']??0)>1000){http_response_code(413);exit;}
switch($action){
 case 'book':
  $data=json_decode(file_get_contents('php://input',false,null,0,1001),true); $name=$data['name']??null;
  if(!is_string($name)||trim($name)===''||mb_strlen($name)>100||count($q['queue'])>=100){http_response_code(400);echo '{"error":"Use a short fictional name or reset this demo queue."}';exit;}
  $token=count($q['queue'])+1;$q['queue'][]=['id'=>$token,'name'=>trim($name),'token'=>$token];
  $reply=['token'=>$token,'session_id'=>$q['session_id']];break;
 case 'next':$q['current_token']=min($q['current_token']+1,count($q['queue']));$reply=['success'=>true];break;
 case 'reset':$q=fresh_queue();$reply=['success'=>true];break;
 default:http_response_code(404);exit;
}
$_SESSION['queue']=$q; echo json_encode($reply);

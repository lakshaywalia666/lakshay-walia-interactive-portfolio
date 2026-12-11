<?php
declare(strict_types=1);
header('Content-Type: application/json');
$id=$_GET['id']??null;
if(!is_string($id)||strlen($id)>50){http_response_code(400);echo '{"status":"error","message":"Invalid report number."}';exit;}
$db=new PDO('sqlite:'.dirname(__DIR__,4).'/.portfolio-library-20261125/seeds/gemlab.sqlite');
$q=$db->prepare('SELECT * FROM reports WHERE reportNo=?');$q->execute([strtoupper(trim($id))]);$report=$q->fetch(PDO::FETCH_ASSOC);
if(!$report){http_response_code(404);echo '{"status":"error","message":"Report not found. Try DEMO-1001."}';exit;}
echo json_encode(['status'=>'success','data'=>$report]);

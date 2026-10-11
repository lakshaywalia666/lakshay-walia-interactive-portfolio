<?php
declare(strict_types=1);
header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');header('X-Robots-Tag: noindex, nofollow');header('Content-Security-Policy: sandbox; default-src \'none\'');
require __DIR__.'/writing-store.php';
try {
    if(($_SERVER['REQUEST_METHOD']??'GET')!=='GET'){http_response_code(405);exit;}
    $id=$_GET['id']??'';if(!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id)){http_response_code(404);exit;}
    $q=portfolio_db()->prepare('SELECT m.filename,m.mime,m.bytes,w.status FROM portfolio_writing_media m JOIN portfolio_writing w ON w.id=m.post_id WHERE m.id=?');$q->execute([$id]);$asset=$q->fetch();
    if(!$asset){http_response_code(404);exit;}
    if($asset['status']!=='published'){portfolio_admin_session();if(!isset($_SESSION['owner'])){http_response_code(404);exit;}session_write_close();}
    if(!preg_match('/^[a-f0-9]{32}\.(?:png|jpg|webp|pdf)$/D',$asset['filename']))throw new RuntimeException('Invalid media name.');
    $path=dirname(__DIR__,2).'/private/writing-media/'.$asset['filename'];if(!is_file($path)||is_link($path)){http_response_code(404);exit;}
    header('Content-Type: '.$asset['mime']);header('Content-Length: '.filesize($path));
    header('Content-Disposition: '.($asset['mime']==='application/pdf'?'attachment':'inline').'; filename="'.$asset['filename'].'"');readfile($path);
}catch(Throwable $e){http_response_code(503);}

<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
require __DIR__.'/writing-store.php';
if(($_SERVER['REQUEST_METHOD']??'GET')!=='GET')portfolio_json(405,['ok'=>false]);
try {
    $db=portfolio_db();$kind=portfolio_text($_GET['kind']??'',24);$query=portfolio_text($_GET['q']??'',120);$page=max(1,min(10000,(int)($_GET['page']??1)));$offset=($page-1)*12;
    $where=["status='published'"];$params=[];
    if($kind!==''){if(!isset(writing_kinds()[$kind]))throw new InvalidArgumentException('Choose a valid writing type.');$where[]='kind=?';$params[]=$kind;}
    foreach(array_slice(preg_split('/\s+/u',$query,-1,PREG_SPLIT_NO_EMPTY),0,10) as $word){$where[]='(title LIKE ? OR summary LIKE ? OR tags LIKE ?)';array_push($params,'%'.$word.'%','%'.$word.'%','%'.$word.'%');}
    $sql=' WHERE '.implode(' AND ',$where);$q=$db->prepare('SELECT COUNT(*) FROM portfolio_writing'.$sql);$q->execute($params);$total=(int)$q->fetchColumn();
    $q=$db->prepare('SELECT id,slug,kind,title,summary,tags,body,published_at,updated_at FROM portfolio_writing'.$sql.' ORDER BY published_at DESC,id DESC LIMIT 12 OFFSET '.$offset);$q->execute($params);
    $items=array_map(function($r){$r=writing_record($r,false);unset($r['id'],$r['sources']);return $r;},$q->fetchAll());
    portfolio_json(200,['ok'=>true,'items'=>$items,'total'=>$total,'page'=>$page]);
}catch(InvalidArgumentException $e){portfolio_json(422,['ok'=>false,'message'=>$e->getMessage()]);}
catch(Throwable $e){portfolio_json(503,['ok'=>false,'message'=>'The writing archive is temporarily unavailable.']);}

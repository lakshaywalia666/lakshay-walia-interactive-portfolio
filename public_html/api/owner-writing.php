<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: private, no-store, max-age=0');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');header('X-Robots-Tag: noindex, nofollow, noarchive');
require __DIR__.'/writing-store.php';
try {
    portfolio_admin_session();portfolio_owner_required();
    if(($_SERVER['REQUEST_METHOD']??'GET')!=='POST')portfolio_json(405,['ok'=>false,'message'=>'Use the secure writing editor.']);
    $input=portfolio_input(1250000);$action=portfolio_text($input['action']??'',32);$db=portfolio_db();
    if($action==='writing-list') {
        $status=portfolio_text($input['status']??'',20);$search=portfolio_text($input['q']??'',120);$where=[];$params=[];
        if($status!==''){if(!in_array($status,['draft','published','archived'],true))throw new InvalidArgumentException('Choose a valid publication filter.');$where[]='status=?';$params[]=$status;}
        if($search!==''){$where[]='(title LIKE ? OR tags LIKE ?)';array_push($params,'%'.$search.'%','%'.$search.'%');}
        $sql=$where?' WHERE '.implode(' AND ',$where):'';$page=max(1,min(10000,(int)($input['page']??1)));$offset=($page-1)*25;
        $q=$db->prepare('SELECT COUNT(*) FROM portfolio_writing'.$sql);$q->execute($params);$total=(int)$q->fetchColumn();
        $q=$db->prepare('SELECT id,slug,kind,title,summary,tags,status,version,published_at,updated_at FROM portfolio_writing'.$sql.' ORDER BY updated_at DESC,id DESC LIMIT 25 OFFSET '.$offset);$q->execute($params);
        portfolio_json(200,['ok'=>true,'items'=>array_map(fn($r)=>writing_record($r),$q->fetchAll()),'total'=>$total,'page'=>$page]);
    }
    if($action==='writing-preview') {
        $body=$input['body']??'';if(!is_string($body)||mb_strlen($body)>200000||strlen($body)>800000)throw new InvalidArgumentException('Writing can contain up to 200,000 characters.');
        portfolio_json(200,['ok'=>true]+writing_render($body));
    }
    if($action==='writing-save')portfolio_json(200,['ok'=>true,'post'=>writing_save($db,$input)]);
    $id=max(0,(int)($input['id']??0));$q=$db->prepare('SELECT * FROM portfolio_writing WHERE id=?');$q->execute([$id]);$post=$q->fetch();
    if(!$post)portfolio_json(404,['ok'=>false,'message'=>'That writing was not found.']);
    if($action==='writing-get')portfolio_json(200,['ok'=>true,'post'=>writing_record($post)]);
    if($action==='writing-history'){
        $q=$db->prepare('SELECT id,version,created_at FROM portfolio_writing_revisions WHERE post_id=? ORDER BY version DESC LIMIT 20');$q->execute([$id]);portfolio_json(200,['ok'=>true,'items'=>$q->fetchAll()]);
    }
    if($action==='writing-restore'){
        $q=$db->prepare('SELECT snapshot FROM portfolio_writing_revisions WHERE post_id=? AND id=?');$q->execute([$id,max(0,(int)($input['revision_id']??0))]);$snapshot=$q->fetchColumn();
        if(!$snapshot)portfolio_json(404,['ok'=>false,'message'=>'That saved version was not found.']);
        $restored=writing_record(json_decode($snapshot,true,512,JSON_THROW_ON_ERROR));$restored['id']=$id;$restored['version']=$input['version']??0;$restored['slug']=$post['slug'];$restored['status']='draft';
        portfolio_json(200,['ok'=>true,'post'=>writing_save($db,$restored)]);
    }
    portfolio_json(405,['ok'=>false,'message'=>'Unsupported writing action.']);
} catch(InvalidArgumentException $e){if(isset($db)&&$db->inTransaction())$db->rollBack();portfolio_json(422,['ok'=>false,'message'=>$e->getMessage()]);}
catch(PDOException $e){if(isset($db)&&$db->inTransaction())$db->rollBack();if($e->getCode()==='23000')portfolio_json(409,['ok'=>false,'message'=>'That URL slug is already in use. Choose a different one.']);error_log('Portfolio writing storage request failed.');portfolio_json(503,['ok'=>false,'message'=>'Writing storage is temporarily unavailable.']);}
catch(Throwable $e){if(isset($db)&&$db->inTransaction())$db->rollBack();error_log('Portfolio writing request failed.');portfolio_json(503,['ok'=>false,'message'=>'Writing is temporarily unavailable. Your local editor text is still here.']);}

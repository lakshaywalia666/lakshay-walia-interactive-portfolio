<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: private, no-store, max-age=0');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');header('X-Robots-Tag: noindex, nofollow, noarchive');
require __DIR__.'/portfolio-store.php';
try {
    portfolio_admin_session();$db=portfolio_db();
    $method=$_SERVER['REQUEST_METHOD'] ?? 'GET';
    $input=$method==='POST' ? portfolio_input() : $_GET;
    $action=portfolio_text($input['action'] ?? 'session',32);
    if ($method==='GET' && $action==='session') {
        portfolio_json(200,['ok'=>true,'authenticated'=>isset($_SESSION['owner']),'email'=>$_SESSION['owner'] ?? null,'csrf'=>$_SESSION['csrf'],'passwordHashAlgorithm'=>portfolio_password_options()[0]===PASSWORD_BCRYPT?'bcrypt':'Argon2id','setupAvailable'=>(int)$db->query('SELECT COUNT(*) FROM portfolio_admin_owner')->fetchColumn()===0]);
    }
    if (!in_array($method,['GET','POST'],true)) portfolio_json(405,['ok'=>false,'message'=>'Unsupported method.']);
    if (in_array($action,['login','setup'],true)) {
        if ($method!=='POST') portfolio_json(405,['ok'=>false,'message'=>'Use a secure form submission.']);
        $bucket=portfolio_login_guard($db,$action);
        $email=strtolower(portfolio_text($input['email'] ?? '',190));
        $password=$input['password'] ?? '';
        if (!is_string($password) || strlen($password)>512 || mb_strlen($password,'UTF-8')>128) portfolio_json(422,['ok'=>false,'message'=>'Use a password of 15 to 128 characters.']);
        if ($action==='setup') {
            $path=dirname(__DIR__,2).'/private/admin-bootstrap.php';
            $setup=is_file($path) ? require $path : [];
            $token=portfolio_text($input['token'] ?? '',128);
            $expected=strtolower((string)portfolio_config()['to_email']);
            if (strlen($token)!==64 || !isset($setup['token_hash'],$setup['expires_at']) || $setup['expires_at']<time() || !hash_equals($setup['token_hash'],hash('sha256',$token)) || $email!==$expected) portfolio_failed_login($db,$bucket);
            if (mb_strlen($password,'UTF-8')<15) portfolio_json(422,['ok'=>false,'message'=>'Choose a unique passphrase with at least 15 characters.']);
            $common=['123456789012345','12345678901234567890','passwordpassword','password123456789','qwertyuiopasdfgh','letmeinletmeinletmein'];
            if (in_array(mb_strtolower($password,'UTF-8'),$common,true) || preg_match('/^(.{1,4})\1{3,}$/us',$password)) portfolio_json(422,['ok'=>false,'message'=>'That password is easy to guess. Choose a longer, unique passphrase.']);
            if ((int)$db->query('SELECT COUNT(*) FROM portfolio_admin_owner')->fetchColumn()!==0) portfolio_json(409,['ok'=>false,'message'=>'The owner account is already activated. Please sign in.']);
            $q=$db->prepare('INSERT INTO portfolio_admin_owner(id,email,password_hash) VALUES (1,?,?)');$q->execute([$email,portfolio_password_hash($password)]);
        } else {
            $owner=$db->query('SELECT email,password_hash FROM portfolio_admin_owner WHERE id=1')->fetch();
            $valid=password_verify(portfolio_password_input($password),$owner['password_hash'] ?? '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.');
            if (!$owner || !hash_equals($owner['email'],$email) || !$valid) portfolio_failed_login($db,$bucket);
            if (portfolio_password_needs_rehash($owner['password_hash'])) {$q=$db->prepare('UPDATE portfolio_admin_owner SET password_hash=? WHERE id=1');$q->execute([portfolio_password_hash($password)]);}
        }
        $q=$db->prepare('DELETE FROM portfolio_admin_attempts WHERE bucket=?');$q->execute([$bucket]);
        session_regenerate_id(true);$_SESSION=['owner'=>$email,'signed_in'=>time(),'last_seen'=>time(),'csrf'=>bin2hex(random_bytes(32))];
        portfolio_json(200,['ok'=>true,'authenticated'=>true,'email'=>$email,'csrf'=>$_SESSION['csrf']]);
    }
    portfolio_owner_required();
    if ($action==='logout' && $method==='POST') {$_SESSION=[];session_destroy();setcookie(session_name(),'', ['expires'=>time()-3600,'path'=>'/','secure'=>getenv('LW_PORTFOLIO_LOCAL_TEST')!=='1','httponly'=>true,'samesite'=>'Strict']);portfolio_json(200,['ok'=>true]);}
    $join=' FROM contact_submissions c LEFT JOIN portfolio_inquiry_details d ON d.public_id=c.public_id';
    if ($action==='leads' && $method==='GET') {
        [$where,$params]=portfolio_filters($input);$page=max(1,min(10000,(int)($input['page'] ?? 1)));$offset=($page-1)*25;
        $q=$db->prepare('SELECT COUNT(*)'.$join.$where);$q->execute($params);$total=(int)$q->fetchColumn();
        $q=$db->prepare('SELECT c.public_id,c.name,c.email,c.phone,c.scope,c.message,c.status,c.created_at,d.project_id,d.requirements,d.timeline,d.budget,d.notes'.$join.$where.' ORDER BY c.created_at DESC,c.id DESC LIMIT 25 OFFSET '.$offset);$q->execute($params);
        $counts=$db->query('SELECT status,COUNT(*) total FROM contact_submissions GROUP BY status')->fetchAll();
        portfolio_json(200,['ok'=>true,'leads'=>$q->fetchAll(),'total'=>$total,'page'=>$page,'counts'=>$counts]);
    }
    if ($action==='save-lead' && $method==='POST') {
        $id=portfolio_text($input['id'] ?? '',36);$status=portfolio_text($input['status'] ?? '',32);$notes=portfolio_text($input['notes'] ?? '',3000);
        if (!in_array($status,['new','contacted','in-progress','closed'],true)) throw new InvalidArgumentException('Choose a valid status.');
        $db->beginTransaction();$q=$db->prepare('SELECT public_id FROM contact_submissions WHERE public_id=? FOR UPDATE');$q->execute([$id]);
        if (!$q->fetchColumn()) {$db->rollBack();portfolio_json(404,['ok'=>false,'message'=>'That enquiry was not found.']);}
        $q=$db->prepare('UPDATE contact_submissions SET status=? WHERE public_id=?');$q->execute([$status,$id]);
        $q=$db->prepare("INSERT INTO portfolio_inquiry_details(public_id,requirements,notes) VALUES (?,'',?) ON DUPLICATE KEY UPDATE notes=VALUES(notes),updated_at=UTC_TIMESTAMP()");$q->execute([$id,$notes]);$db->commit();portfolio_json(200,['ok'=>true]);
    }
    if ($action==='export' && $method==='POST') {
        [$where,$params]=portfolio_filters($input);$q=$db->prepare('SELECT c.public_id,c.created_at,c.name,c.email,c.phone,c.scope,d.project_id,c.status,d.timeline,d.budget,c.message,d.notes'.$join.$where.' ORDER BY c.created_at DESC,c.id DESC LIMIT 5000');$q->execute($params);
        header('Content-Type: text/csv; charset=utf-8');header('Content-Disposition: attachment; filename="portfolio-enquiries.csv"');
        $out=fopen('php://output','w');fwrite($out,"\xEF\xBB\xBF");fputcsv($out,['Reference','Created UTC','Name','Email','Phone','Scope','Project','Status','Timeline','Budget','Requirements','Notes'],',','"','');
        while ($row=$q->fetch()) fputcsv($out,array_map('portfolio_csv_cell',array_values($row)),',','"','');fclose($out);exit;
    }
    if ($action==='testimonials' && $method==='GET') portfolio_json(200,['ok'=>true,'items'=>$db->query('SELECT * FROM portfolio_testimonials ORDER BY updated_at DESC,id DESC LIMIT 100')->fetchAll()]);
    if ($action==='save-testimonial' && $method==='POST') {
        $project=portfolio_text($input['project_id'] ?? '',100);$quote=portfolio_text($input['quote'] ?? '',1500);$attribution=portfolio_text($input['attribution'] ?? '',190);$note=portfolio_text($input['evidence_note'] ?? '',500);$status=portfolio_text($input['status'] ?? 'draft',20);$permission=($input['permission'] ?? false)===true?1:0;
        if (!isset(portfolio_projects()[$project]) || mb_strlen($quote)<10 || $attribution==='') throw new InvalidArgumentException('Choose a project and enter the exact quote and approved attribution.');
        if (!in_array($status,['draft','approved'],true) || ($status==='approved' && !$permission)) throw new InvalidArgumentException('Publication needs recorded client permission. Save as a draft until permission is available.');
        $id=max(0,(int)($input['id'] ?? 0));
        if ($id) {$q=$db->prepare('UPDATE portfolio_testimonials SET project_id=?,quote=?,attribution=?,evidence_note=?,status=?,permission_recorded=?,updated_at=UTC_TIMESTAMP() WHERE id=?');$q->execute([$project,$quote,$attribution,$note,$status,$permission,$id]);}
        else {$q=$db->prepare('INSERT INTO portfolio_testimonials(project_id,quote,attribution,evidence_note,status,permission_recorded) VALUES (?,?,?,?,?,?)');$q->execute([$project,$quote,$attribution,$note,$status,$permission]);$id=(int)$db->lastInsertId();}
        portfolio_json(200,['ok'=>true,'id'=>$id]);
    }
    portfolio_json(405,['ok'=>false,'message'=>'Unsupported action or method.']);
} catch (InvalidArgumentException $e) {portfolio_json(422,['ok'=>false,'message'=>$e->getMessage()]);}
catch (Throwable $e) {if (isset($db) && $db->inTransaction()) $db->rollBack();error_log('Portfolio dashboard request failed.');portfolio_json(503,['ok'=>false,'message'=>'The dashboard service is temporarily unavailable.']);}

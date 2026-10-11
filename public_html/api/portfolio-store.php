<?php
declare(strict_types=1);

function portfolio_config(): array {
    $config = [
        'db_host' => getenv('LW_DB_HOST') ?: '', 'db_name' => getenv('LW_DB_NAME') ?: '',
        'db_user' => getenv('LW_DB_USER') ?: '', 'db_password' => getenv('LW_DB_PASSWORD') ?: '',
        'hash_salt' => getenv('LW_CONTACT_HASH_SALT') ?: '',
        'to_email' => getenv('LW_CONTACT_TO') ?: 'hellolakshaywalia@gmail.com',
    ];
    $path = dirname(__DIR__, 2) . '/private/contact-config.php';
    if (is_file($path)) $config = array_merge($config, require $path);
    return $config;
}
function portfolio_db(): PDO {
    $c = portfolio_config();
    foreach (['db_host','db_name','db_user','db_password','hash_salt'] as $key) {
        if (($c[$key] ?? '') === '') throw new RuntimeException('Portfolio storage is not configured.');
    }
    return new PDO('mysql:host='.$c['db_host'].';dbname='.$c['db_name'].';charset=utf8mb4', $c['db_user'], $c['db_password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES=>false]);
}
function portfolio_password_options(): array {
    if (defined('PASSWORD_ARGON2ID') && in_array('argon2id',password_algos(),true)) {
        return [PASSWORD_ARGON2ID,['memory_cost'=>65536,'time_cost'=>3,'threads'=>1]];
    }
    return [PASSWORD_BCRYPT,['cost'=>12]];
}
function portfolio_password_input(string $password): string {
    $path=dirname(__DIR__,2).'/private/admin-security.php';
    $security=is_file($path) ? require $path : [];
    $pepper=$security['password_pepper'] ?? getenv('LW_ADMIN_PASSWORD_PEPPER');
    if (!is_string($pepper) || strlen($pepper)<64) throw new RuntimeException('Private password protection is not configured.');
    // A separate private pepper protects password hashes if the database alone leaks.
    return hash_hmac('sha256',$password,$pepper);
}
function portfolio_password_hash(string $password): string {
    [$algorithm,$options]=portfolio_password_options();return password_hash(portfolio_password_input($password),$algorithm,$options);
}
function portfolio_password_needs_rehash(string $hash): bool {
    [$algorithm,$options]=portfolio_password_options();return password_needs_rehash($hash,$algorithm,$options);
}
function portfolio_text(mixed $value, int $limit): string {
    if (!is_scalar($value) && $value !== null) throw new InvalidArgumentException('Please use text values.');
    return mb_substr(trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u','',(string)$value) ?? ''),0,$limit,'UTF-8');
}
function portfolio_projects(): array {
    $rows = json_decode((string)file_get_contents(dirname(__DIR__).'/data/projects.json'),true,512,JSON_THROW_ON_ERROR);
    return array_column($rows, 'name', 'id');
}
function portfolio_timelines(): array { return ['', 'Exploring options', 'Within 2 weeks', '1–2 months', '3–6 months', 'Flexible']; }
function portfolio_budgets(): array { return ['', 'Prefer to discuss', 'Under ₹25,000', '₹25,000–₹75,000', '₹75,000–₹2,00,000', '₹2,00,000+']; }
function portfolio_json(int $code, array $payload): never {
    http_response_code($code); echo json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit;
}
function portfolio_admin_session(): void {
    $local = getenv('LW_PORTFOLIO_LOCAL_TEST') === '1';
    $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['SERVER_PORT'] ?? '') === '443';
    if (!$https && !$local) portfolio_json(403,['ok'=>false,'message'=>'Use the secure dashboard URL.']);
    ini_set('session.use_strict_mode','1'); ini_set('session.use_only_cookies','1');
    $path=dirname(__DIR__,2).'/private/admin-sessions';
    if (!is_dir($path) || is_link($path)) throw new RuntimeException('Private session storage is not configured.');
    session_save_path($path);ini_set('session.gc_maxlifetime','28800');
    session_name($local ? 'lw-admin-local' : '__Host-lw-admin');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>!$local,'httponly'=>true,'samesite'=>'Strict']);
    session_start();
    $now = time();
    if (isset($_SESSION['owner']) && ($now - ($_SESSION['last_seen'] ?? 0) > 1800 || $now - ($_SESSION['signed_in'] ?? 0) > 28800)) {
        $_SESSION=[]; session_regenerate_id(true);
    }
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    if (isset($_SESSION['owner'])) $_SESSION['last_seen']=$now;
}
function portfolio_owner_required(): void {
    if (!isset($_SESSION['owner'])) portfolio_json(401,['ok'=>false,'message'=>'Please sign in to the private dashboard.']);
}
function portfolio_input(int $limit=30000): array {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) portfolio_json(413,['ok'=>false,'message'=>'The request is too large.']);
    $stream=fopen('php://input','rb');$raw=stream_get_contents($stream,$limit+1);fclose($stream);
    if ($raw===false || strlen($raw)>$limit) portfolio_json(413,['ok'=>false,'message'=>'The request is too large.']);
    $input=json_decode($raw,true);
    if (!is_array($input)) portfolio_json(422,['ok'=>false,'message'=>'Invalid request.']);
    portfolio_verify_csrf($input['csrf']??null);
    return $input;
}
function portfolio_verify_csrf(mixed $csrf): void {
    $host=strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $origin=(string)($_SERVER['HTTP_ORIGIN'] ?? '');
    $expected=(getenv('LW_PORTFOLIO_LOCAL_TEST')==='1'?'http':'https').'://'.$host;
    if ($origin !== $expected || (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] !== 'same-origin')) portfolio_json(403,['ok'=>false,'message'=>'This request could not be verified.']);
    if (!is_string($csrf) || !hash_equals($_SESSION['csrf'],$csrf)) portfolio_json(403,['ok'=>false,'message'=>'Your session changed. Refresh and try again.']);
}
function portfolio_login_guard(PDO $db, string $action): string {
    $bucket=hash_hmac('sha256',$action.'|'.($_SERVER['REMOTE_ADDR'] ?? 'unknown'),portfolio_config()['hash_salt']);
    $db->beginTransaction();
    $q=$db->prepare('INSERT INTO portfolio_admin_attempts(bucket,failures,started_at) VALUES (?,0,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE bucket=VALUES(bucket)');$q->execute([$bucket]);
    $q=$db->prepare('SELECT failures,started_at FROM portfolio_admin_attempts WHERE bucket=? FOR UPDATE');$q->execute([$bucket]);$r=$q->fetch();
    $expired=strtotime($r['started_at'].' UTC')<=time()-900;
    if (!$expired && (int)$r['failures']>=5) {$db->rollBack();portfolio_json(429,['ok'=>false,'message'=>'Too many attempts. Try again in 15 minutes.']);}
    $q=$db->prepare('UPDATE portfolio_admin_attempts SET failures=?,started_at=IF(?,UTC_TIMESTAMP(),started_at) WHERE bucket=?');$q->execute([$expired?1:(int)$r['failures']+1,$expired?1:0,$bucket]);$db->commit();
    return $bucket;
}
function portfolio_failed_login(PDO $db, string $bucket): never {
    portfolio_json(401,['ok'=>false,'message'=>'The login or activation details are incorrect.']);
}
function portfolio_filters(array $input): array {
    $where=[];$params=[];
    $status=portfolio_text($input['status'] ?? '',32);$project=portfolio_text($input['project'] ?? '',100);$search=portfolio_text($input['q'] ?? '',120);
    if ($status !== '' && !in_array($status,['new','contacted','in-progress','closed'],true)) throw new InvalidArgumentException('Choose a valid status.');
    if ($project !== '' && !isset(portfolio_projects()[$project])) throw new InvalidArgumentException('Choose a valid project.');
    if ($status !== '') {$where[]='c.status=?';$params[]=$status;}
    if ($project !== '') {$where[]='d.project_id=?';$params[]=$project;}
    if ($search !== '') {$where[]='(c.name LIKE ? OR c.email LIKE ? OR c.message LIKE ?)';array_push($params,'%'.$search.'%','%'.$search.'%','%'.$search.'%');}
    return [$where ? ' WHERE '.implode(' AND ',$where) : '',$params];
}
function portfolio_csv_cell(mixed $value): string {
    $value=(string)$value;
    if (preg_match('/^[\s]*[=+@\-]/u',$value)) $value="'".$value;
    return $value;
}

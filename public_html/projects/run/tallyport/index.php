<?php
declare(strict_types=1);

$base = '/projects/run/tallyport';
$local = PHP_SAPI === 'cli-server';
$method = $_SERVER['REQUEST_METHOD'];
$url = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($local && in_array($url, [$base.'/style.css', $base.'/ui.js'], true)) return false;
$path = substr($url, strlen($base)) ?: '/';
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; frame-ancestors 'self'");
function stopDemo(int $status, string $message): never {
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    exit($message);
}
if (!str_starts_with($url, $base.'/') || !preg_match('~^/(?:|payments|new|(?:payment|pay|receipt)/[a-f0-9]{48})$~D', $path)) stopDemo(404, 'Page not found.');
if (!in_array($method, ['GET','HEAD','POST'], true)) stopDemo(405, 'Method unavailable.');
if ($method === 'POST') {
    $origin = $local ? 'http://'.$_SERVER['HTTP_HOST'] : 'https://lakshaywalia.com';
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $origin) stopDemo(403, 'Submit this form from your sandbox.');
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 2048) stopDemo(413, 'Form is too large.');
}
session_name('lw_tallyport_demo');
session_set_cookie_params(['path'=>$base.'/','secure'=>!$local,'httponly'=>true,'samesite'=>'Lax']);
session_start(['use_strict_mode'=>true]);
$runner = $local ? dirname(__DIR__,4).'/project-demos/tallyport/portfolio.mjs'
                 : dirname(__DIR__,4).'/.portfolio-tallyport-v1/tallyport/portfolio.mjs';
$command = $local ? ['node',$runner] : ['/usr/bin/timeout','15','/opt/alt/alt-nodejs24/root/usr/bin/node',$runner];
$process = proc_open($command, [['pipe','r'],['pipe','w'],['file','php://stderr','a']], $pipes);
if (!is_resource($process)) stopDemo(503, 'The sandbox is temporarily unavailable.');
$payload = json_encode(['path'=>$path,'method'=>$method==='HEAD'?'GET':$method,'query'=>(object)$_GET,
    'form'=>(object)$_POST,'state'=>$_SESSION['ledger'] ?? null], JSON_THROW_ON_ERROR);
// A ledger can exceed a pipe buffer, especially on Windows.
$offset = 0;
while ($offset < strlen($payload)) {
    $written = fwrite($pipes[0], substr($payload,$offset,16384));
    if (!$written) break;
    $offset += $written;
}
fclose($pipes[0]);
$output = stream_get_contents($pipes[1]);
fclose($pipes[1]);
$status = proc_close($process);
$result = json_decode($output,true);
if ($status !== 0 || !isset($result['status'])) stopDemo(503, 'The sandbox could not complete this request.');
if (isset($result['state'])) $_SESSION['ledger'] = $result['state'];
session_write_close();
http_response_code($result['status']);
if (isset($result['location'])) { header('Location: '.$result['location']); exit; }
header('Content-Type: text/html; charset=utf-8');
if ($method !== 'HEAD') echo $result['html'];

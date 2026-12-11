<?php
declare(strict_types=1);
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    http_response_code(503);
    echo 'The local prototype contains the original screens. Billing sign-in requires the missing office database schema.';
    exit;
}
$pages = ['/' => 'index.php', '/index.php' => 'index.php', '/gold-office/index.php' => 'gold-office/index.php', '/gold-office/' => 'gold-office/index.php'];
if (!isset($pages[$path])) { http_response_code(404); exit; }
define('READ_ONLY_LOGIN_PREVIEW', true);
require getcwd().'/'.$pages[$path];

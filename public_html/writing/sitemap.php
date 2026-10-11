<?php
declare(strict_types=1);
require dirname(__DIR__).'/api/writing-store.php';header('Content-Type: application/xml; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
try{$rows=portfolio_db()->query("SELECT slug,updated_at FROM portfolio_writing WHERE status='published' ORDER BY id LIMIT 10000")->fetchAll();}catch(Throwable $e){http_response_code(503);exit;}
echo '<?xml version="1.0" encoding="UTF-8"?>';?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><?php foreach($rows as $r):?><url><loc><?=htmlspecialchars('https://lakshaywalia.com/writing/read.php?slug='.rawurlencode($r['slug']),ENT_XML1|ENT_QUOTES,'UTF-8')?></loc><lastmod><?=str_replace(' ','T',$r['updated_at'])?>Z</lastmod></url><?php endforeach;?></urlset>

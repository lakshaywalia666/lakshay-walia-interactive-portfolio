<?php
declare(strict_types=1);
require dirname(__DIR__).'/api/writing-store.php';header('Content-Type: application/rss+xml; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
function rss_escape(string $s):string{return htmlspecialchars($s,ENT_XML1|ENT_QUOTES,'UTF-8');}
try {$rows=portfolio_db()->query("SELECT slug,title,summary,published_at FROM portfolio_writing WHERE status='published' ORDER BY published_at DESC,id DESC LIMIT 30")->fetchAll();}
catch(Throwable $e){http_response_code(503);exit;}
echo '<?xml version="1.0" encoding="UTF-8"?>';
?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Lakshay Walia · Writing</title><link>https://lakshaywalia.com/writing/</link><description>Project notes, cloud architecture and long-form research.</description><language>en</language><atom:link href="https://lakshaywalia.com/writing/feed.php" rel="self" type="application/rss+xml"/><?php foreach($rows as $r):$url='https://lakshaywalia.com/writing/read.php?slug='.rawurlencode($r['slug']);?><item><title><?=rss_escape($r['title'])?></title><link><?=rss_escape($url)?></link><guid isPermaLink="true"><?=rss_escape($url)?></guid><description><?=rss_escape($r['summary'])?></description><pubDate><?=gmdate(DATE_RSS,strtotime($r['published_at'].' UTC'))?></pubDate></item><?php endforeach;?></channel></rss>

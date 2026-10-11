<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
require __DIR__.'/portfolio-store.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET')!=='GET') portfolio_json(405,['ok'=>false]);
try {$db=portfolio_db();$rows=$db->query("SELECT project_id,quote,attribution FROM portfolio_testimonials WHERE status='approved' AND permission_recorded=1 ORDER BY updated_at DESC,id DESC LIMIT 30")->fetchAll();portfolio_json(200,['ok'=>true,'testimonials'=>$rows]);}
catch (Throwable $e) {portfolio_json(503,['ok'=>false,'testimonials'=>[]]);}

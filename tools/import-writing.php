<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit(1);
$config=$argv[1]??'';if(!$config||!is_file($config))exit("Pass the private contact-config.php path.\n");
$c=require $config;$p=new PDO("mysql:host=".$c['db_host'].";dbname=".$c['db_name'].";charset=utf8mb4",$c['db_user'],$c['db_password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$p->exec(file_get_contents(__DIR__.'/../public_html/database/portfolio_writing.sql'));
$posts=json_decode(file_get_contents(__DIR__.'/../content/writing-seed.json'),true,512,JSON_THROW_ON_ERROR);$count=0;$p->beginTransaction();
foreach($posts as $post){$q=$p->prepare('SELECT id FROM portfolio_writing WHERE slug=?');$q->execute([$post['slug']]);if($q->fetchColumn())continue;
$q=$p->prepare("INSERT INTO portfolio_writing(slug,kind,title,summary,tags,body,sources,status,published_at) VALUES (?,?,?,?,?,?,?,'published',UTC_TIMESTAMP())");$q->execute([$post['slug'],$post['kind'],$post['title'],$post['summary'],json_encode($post['tags']),$post['body'],json_encode($post['sources'])]);$id=$p->lastInsertId();$q=$p->prepare('SELECT * FROM portfolio_writing WHERE id=?');$q->execute([$id]);$saved=$q->fetch();$q=$p->prepare('INSERT INTO portfolio_writing_revisions(post_id,version,snapshot) VALUES (?,1,?)');$q->execute([$id,json_encode($saved)]);$count++;}
$p->commit();echo $count." seed posts imported. Existing owner edits were preserved.\n";

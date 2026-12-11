<?php
if (session_status()!==PHP_SESSION_ACTIVE){
 session_name('lw_journal');
 session_set_cookie_params(['secure'=>true,'httponly'=>true,'samesite'=>'Lax','path'=>'/projects/library/khayalgali/']);
 session_start(['use_strict_mode'=>true]);
}
header('Cache-Control: private, no-store');
if ((int)($_SERVER['CONTENT_LENGTH']??0)>24000 || !empty($_FILES)){http_response_code(413);exit('This demo accepts short text entries.');}
$pdo=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$pdo->exec("CREATE TABLE journal_entries(id INTEGER PRIMARY KEY,title TEXT,category TEXT,content TEXT,media_type TEXT DEFAULT 'text',media_path TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);CREATE TABLE contact_messages(id INTEGER PRIMARY KEY,sender_name TEXT,sender_email TEXT,message_text TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);");
$sample=['id'=>1,'title'=>'An afternoon at the library','category'=>'Journal','content'=>'The light moved across the reading table as the last train rolled past. I closed the book, kept the page marked, and stayed another minute.','media_type'=>'text','media_path'=>null,'created_at'=>'2026-11-25 09:00:00'];
foreach(['journal_entries'=>$_SESSION['entries']??[$sample],'contact_messages'=>$_SESSION['letters']??[]] as $table=>$rows){
 foreach($rows as $row){$q=$pdo->prepare('INSERT INTO '.$table.' VALUES('.implode(',',array_fill(0,count($row),'?')).')');$q->execute(array_values($row));}
}
if($_SERVER['REQUEST_METHOD']==='POST' && (count($_SESSION['entries']??[])>=45 || count($_SESSION['letters']??[])>=45)){http_response_code(429);exit('Demo session is full.');}
register_shutdown_function(function()use($pdo){
 $_SESSION['entries']=$pdo->query('SELECT * FROM journal_entries')->fetchAll(PDO::FETCH_ASSOC);
 $_SESSION['letters']=$pdo->query('SELECT * FROM contact_messages')->fetchAll(PDO::FETCH_ASSOC);
});

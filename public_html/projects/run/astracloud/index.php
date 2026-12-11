<?php
declare(strict_types=1);
header('Cache-Control: no-store');$output='';
if($_SERVER['REQUEST_METHOD']==='POST'){
 $preset=$_POST['template']??'python-fastapi-template';
 if(!in_array($preset,['python-fastapi-template','react-frontend-template','cronjob-template'],true)){http_response_code(400);exit;}
 $workspace=sys_get_temp_dir().'/lw-blueprint-'.bin2hex(random_bytes(12));mkdir($workspace,0700);
 $sources=__DIR__.'/blueprint';
 function gitStep(array $args,string $cwd):string{
  $p=proc_open(array_merge(['/usr/bin/git','-c','core.hooksPath=/dev/null','-c','user.name=AstraCloud Demo','-c','user.email=demo@example.invalid'], $args),[['file','/dev/null','r'],['pipe','w'],['pipe','w']],$pipes,$cwd,['PATH'=>'/usr/bin:/bin','HOME'=>$cwd,'GIT_CONFIG_NOSYSTEM'=>'1','LC_ALL'=>'C']);
  $out=stream_get_contents($pipes[1]);$err=stream_get_contents($pipes[2]);fclose($pipes[1]);fclose($pipes[2]);if(proc_close($p)!==0)throw new RuntimeException('Git command failed');return trim($out);
 }
 try{
  copy($sources.'/README.md',$workspace.'/README.md');mkdir($workspace.'/templates');copy($sources.'/'.$preset.'.md',$workspace.'/templates/'.$preset.'.md');
  gitStep(['init','-q'],$workspace);gitStep(['add','.'],$workspace);gitStep(['commit','-q','-m','docs: initialize astracloud idp phase 0'],$workspace);gitStep(['branch','-M','main'],$workspace);
  $output=gitStep(['log','-1','--format=%h · %s · %D'],$workspace)."\n\n".gitStep(['ls-tree','-r','--name-only','HEAD'],$workspace);
 }catch(Throwable $err){http_response_code(503);$output='The Git workspace could not be created.';}
 finally{foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($workspace,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST) as $f){$f->isDir()?rmdir($f->getPathname()):unlink($f->getPathname());}rmdir($workspace);}
}
?><!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../demo.css"><title>AstraCloud | Live demo by Lakshay Walia</title>
<link rel="canonical" href="https://lakshaywalia.com/projects/run/astracloud/">
<meta name="description" content="Run the blueprint’s Git initialization and inspect the commit and file tree.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Lakshay Walia">
<meta property="og:url" content="https://lakshaywalia.com/projects/run/astracloud/">
<meta property="og:title" content="AstraCloud | Live demo by Lakshay Walia">
<meta property="og:description" content="Run the blueprint’s Git initialization and inspect the commit and file tree.">
<meta property="og:image" content="https://lakshaywalia.com/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="AstraCloud | Live demo by Lakshay Walia">
<meta name="twitter:description" content="Run the blueprint’s Git initialization and inspect the commit and file tree.">
<meta name="twitter:image" content="https://lakshaywalia.com/og.png"><main><a href="/projects/library/">← Project library</a><h1>AstraCloud</h1><p>Choose a template from the platform blueprint and run its phase-zero Git workflow. Each run creates a temporary repository, commits the original project documents, and shows the resulting tree.</p><form method="post"><label>Template <select name="template"><option>python-fastapi-template</option><option>react-frontend-template</option><option>cronjob-template</option></select></label><button>Initialize repository</button></form><?php if($output!==''): ?><pre><?= htmlspecialchars($output,ENT_QUOTES,'UTF-8') ?></pre><?php endif ?></main></html>

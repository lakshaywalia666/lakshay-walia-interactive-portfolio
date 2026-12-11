<?php
declare(strict_types=1);
require dirname(__DIR__).'/api/writing-store.php';
header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
$post=null;$unavailable=false;
try {
    $slug=$_GET['slug']??'';
    if(is_string($slug)&&strlen($slug)<=90&&preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$slug)){
        $q=portfolio_db()->prepare("SELECT * FROM portfolio_writing WHERE slug=? AND status='published'");$q->execute([$slug]);$row=$q->fetch();if($row)$post=writing_record($row);
    }
}catch(Throwable $e){$unavailable=true;}
if(!$post){http_response_code($unavailable?503:404);header('X-Robots-Tag: noindex');}
$title=$post['title']??($unavailable?'Writing temporarily unavailable':'Writing not available');$summary=$post['summary']??'This writing is not currently published. Explore the public writing archive.';
$canonical='https://lakshaywalia.com'.($post['url']??'/writing/');$rendered=$post?writing_render($post['body']):['html'=>'','toc'=>[]];
$schema=['@context'=>'https://schema.org','@type'=>$post&&$post['kind']==='thesis'?'ScholarlyArticle':'Article','headline'=>$title,'description'=>$summary,'url'=>$canonical,'image'=>'https://lakshaywalia.com/og.png','author'=>['@type'=>'Person','name'=>'Lakshay Walia','url'=>'https://lakshaywalia.com/']];
if($post){$schema['datePublished']=str_replace(' ','T',$post['published_at']).'Z';$schema['dateModified']=str_replace(' ','T',$post['updated_at']).'Z';}
?><!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script>(()=>{try{const saved=localStorage.getItem('lw-theme');document.documentElement.dataset.theme=saved==='dark'?'dark':'light';}catch{document.documentElement.dataset.theme='light';}})();</script>
<title><?=writing_escape($title)?> — Lakshay Walia</title><meta name="description" content="<?=writing_escape($summary)?>"><link rel="canonical" href="<?=writing_escape($canonical)?>"><link rel="icon" href="/favicon.svg?v=20261011-16">
<meta property="og:type" content="article"><meta property="og:title" content="<?=writing_escape($title)?>"><meta property="og:description" content="<?=writing_escape($summary)?>"><meta property="og:url" content="<?=writing_escape($canonical)?>"><meta property="og:image" content="https://lakshaywalia.com/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="Lakshay Walia · Writing" href="/writing/feed.php"><link rel="stylesheet" href="/css/portfolio.css?v=20261011-16"><link rel="stylesheet" href="/css/future.css?v=20261011-16"><link rel="stylesheet" href="/css/experience.css?v=20261011-16"><link rel="stylesheet" href="/css/writing.css?v=20261011-16">
<script defer src="/js/portfolio.js?v=20261112-6"></script><script defer src="/js/experience.js?v=20261112-1"></script><script type="module" src="/js/writing-reader.js?v=20261011-16"></script>
<?php if($post):?><script type="application/ld+json"><?=json_encode($schema,JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT)?></script><?php endif;?><link rel="stylesheet" href="/css/pages.css?v=20261112-1"><script defer src="/js/page-navigation.js?v=20261112-1"></script>
<link rel="stylesheet" href="/css/editorial.css?v=20261112-7">
</head>
<body><a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header" data-site-header>
    <div class="shell nav-shell">
      <a class="brand" href="/" aria-label="Lakshay Walia home"><span class="brand-copy">Lakshay Walia</span></a>
      <div class="nav-wrap">
        <nav class="site-nav" id="site-nav" aria-label="Primary navigation" data-site-nav>
          <a href="/projects.html">Projects</a><a href="/services/">Services</a><a href="/writing/">Writing</a><a href="/about/">About</a><a href="/contact/">Contact</a>
        </nav>
        <div class="nav-actions">
          <button class="theme-toggle" type="button" aria-label="Use dark theme" aria-pressed="false" data-theme-toggle><span class="editorial-theme-symbol" aria-hidden="true">◐</span></button>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open navigation" data-menu-toggle><span></span><span></span></button>
        </div>
      </div>
    </div>
  </header>
<main id="main"><section class="writing-reader-hero shell"><a class="text-link" href="/writing/">← All writing</a><p class="eyebrow"><?=writing_escape($post?writing_kinds()[$post['kind']]:'Writing')?></p><h1><?=writing_escape($title)?></h1><p class="writing-abstract"><?=writing_escape($summary)?></p>
<?php if($post):?><div class="writing-meta"><span>By Lakshay Walia</span><span><?=$post['reading_minutes']?> min read</span><time datetime="<?=writing_escape(str_replace(' ','T',$post['published_at']).'Z')?>"><?=gmdate('j M Y',strtotime($post['published_at'].' UTC'))?></time></div><div class="writing-tags"><?php foreach($post['tags'] as $tag):?><span><?=writing_escape($tag)?></span><?php endforeach;?></div><div class="hero-actions"><button class="button button-secondary" type="button" data-print-writing>Print / save PDF ↗</button><button class="button button-secondary" type="button" data-copy-writing>Copy link ↗</button></div><p class="writing-share-status" data-writing-share-status role="status"></p><?php endif;?></section>
<?php if($post):?><div class="shell writing-reader-layout"><article class="writing-prose" data-writing-body><?=$rendered['html']?>
<?php if($post['sources']):?><section class="writing-references"><h2 id="references">References & further reading</h2><ol><?php foreach($post['sources'] as $source):?><li><a href="<?=writing_escape($source['url'])?>" target="_blank" rel="noopener noreferrer"><?=writing_escape($source['title'])?></a></li><?php endforeach;?></ol></section><?php endif;?></article><aside class="writing-toc"><p class="eyebrow">On this page</p><nav aria-label="Writing contents"><?php foreach($rendered['toc'] as $heading):?><a href="#<?=$heading['id']?>" class="<?=$heading['level']>2?'toc-subsection':''?>"><?=writing_escape($heading['title'])?></a><?php endforeach;?><?php if($post['sources']):?><a href="#references">References</a><?php endif;?></nav><p class="small">Updated <?=gmdate('j M Y',strtotime($post['updated_at'].' UTC'))?></p></aside></div><section class="shell writing-next"><p class="eyebrow">Put the idea to work</p><h2>Have a workflow in mind?</h2><p>Explore a related project or turn the idea into a clear brief.</p><div class="hero-actions"><a class="button button-primary" href="/brief/">Build a brief ↗</a><a class="button button-secondary" href="/projects.html">Explore projects ↗</a></div></section><?php else:?><section class="shell writing-next"><a class="button button-primary" href="/writing/">Explore published writing ↗</a></section><?php endif;?></main>
<footer class="site-footer"><div class="shell footer-bottom"><span>© <?=gmdate('Y')?> Lakshay Walia</span><a href="/writing/feed.php">Follow via RSS ↗</a></div></footer></body></html>

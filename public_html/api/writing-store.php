<?php
declare(strict_types=1);
require_once __DIR__.'/portfolio-store.php';

function writing_escape(string $text): string {return htmlspecialchars($text,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function writing_kinds(): array {return ['article'=>'Article','research-note'=>'Research note','thesis'=>'Thesis / long-form'];}
function writing_url(string $url): bool {
    if (preg_match('~^/(?!/)[A-Za-z0-9/_.?&=:#%+\-]*$~D',$url)) return true;
    $parts=parse_url($url);
    return filter_var($url,FILTER_VALIDATE_URL)!==false && ($parts['scheme']??'')==='https' && !empty($parts['host']) && !isset($parts['user']) && !isset($parts['pass']);
}
function writing_inline(string $text): string {
    $tokens=preg_split('~(`[^`\n]+`|!?\[[^\]\n]*\]\([^\s)]+\))~u',$text,-1,PREG_SPLIT_DELIM_CAPTURE);
    $out='';
    foreach ($tokens as $part) {
        if (preg_match('~^`([^`\n]+)`$~u',$part,$m)) {$out.='<code>'.writing_escape($m[1]).'</code>';continue;}
        if(preg_match('~^!\[([^\]\n]*)\]\((/(?:api/writing-image\.php\?id=[a-f0-9]{32}|images/original-ui/[a-z0-9_-]+\.(?:png|jpg|jpeg|webp)))\)$~u',$part,$m)){
            $out.='<img src="'.writing_escape($m[2]).'" alt="'.writing_escape($m[1]).'" loading="lazy">';continue;
        }
        if (preg_match('~^\[([^\]\n]+)\]\(([^\s)]+)\)$~u',$part,$m) && writing_url($m[2])) {
            $external=str_starts_with($m[2],'https://');
            $out.='<a href="'.writing_escape($m[2]).'"'.($external?' target="_blank" rel="noopener noreferrer"':'').'>'.writing_escape($m[1]).'</a>';continue;
        }
        $safe=writing_escape($part);
        $safe=preg_replace('~\*\*([^*\n]+)\*\*~u','<strong>$1</strong>',$safe);
        $safe=preg_replace('~(?<!\*)\*([^*\n]+)\*(?!\*)~u','<em>$1</em>',$safe);
        $out.=$safe;
    }
    return $out;
}
// Only this small Markdown vocabulary produces HTML. Raw HTML remains escaped text.
function writing_render(string $body): array {
    $lines=explode("\n",str_replace(["\r\n","\r"],"\n",$body));$html='';$toc=[];$paragraph=[];$list='';$code=null;$language='';
    $flush=function() use (&$html,&$paragraph,&$list): void {
        if ($paragraph) {$html.='<p>'.implode('<br>',array_map('writing_inline',$paragraph)).'</p>';$paragraph=[];}
        if ($list!=='') {$html.='</'.$list.'>';$list='';}
    };
    foreach ($lines as $line) {
        if ($code!==null) {if (preg_match('/^\s*```\s*$/',$line)) {$html.='<pre><code'.($language!==''?' class="language-'.writing_escape($language).'"':'').'>'.writing_escape(implode("\n",$code)).'</code></pre>';$code=null;}else $code[]=$line;continue;}
        if (preg_match('/^\s*```([a-zA-Z0-9_+\-]*)\s*$/',$line,$m)) {$flush();$code=[];$language=$m[1];continue;}
        if (trim($line)==='') {$flush();continue;}
        if (preg_match('/^(#{1,5})\s+(.+)$/u',$line,$m)) {$flush();$level=min(6,strlen($m[1])+1);$id='section-'.(count($toc)+1);$toc[]=['id'=>$id,'title'=>$m[2],'level'=>$level];$html.='<h'.$level.' id="'.$id.'">'.writing_inline($m[2]).'</h'.$level.'>';continue;}
        if (preg_match('/^\s*(?:---|\*\*\*)\s*$/',$line)) {$flush();$html.='<hr>';continue;}
        if (preg_match('/^>\s?(.*)$/u',$line,$m)) {$flush();$html.='<blockquote><p>'.writing_inline($m[1]).'</p></blockquote>';continue;}
        if (preg_match('/^\s*(?:([-*])|\d+\.)\s+(.+)$/u',$line,$m)) {
            $type=$m[1]!==''?'ul':'ol';if ($paragraph || ($list!=='' && $list!==$type)) $flush();
            if ($list==='') {$list=$type;$html.='<'.$type.'>';}$html.='<li>'.writing_inline($m[2]).'</li>';continue;
        }
        if ($list!=='') $flush();$paragraph[]=$line;
    }
    if ($code!==null) $html.='<pre><code>'.writing_escape(implode("\n",$code)).'</code></pre>';
    $flush();return ['html'=>$html,'toc'=>$toc];
}
function writing_record(array $row, bool $body=true): array {
    foreach(['id','version'] as $key) if(isset($row[$key]))$row[$key]=(int)$row[$key];
    $row['tags']=json_decode($row['tags']??'[]',true)?:[];$row['sources']=json_decode($row['sources']??'[]',true)?:[];
    if(isset($row['body'])) {$row['reading_minutes']=max(1,(int)ceil(preg_match_all('/\S+/u',$row['body'])/220));if(!$body)unset($row['body']);}
    if(isset($row['slug']))$row['url']='/writing/read.php?slug='.rawurlencode($row['slug']);
    return $row;
}

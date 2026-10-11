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
function writing_validate(array $input): array {
    $title=portfolio_text($input['title']??'',180);$slug=portfolio_text($input['slug']??'',90);$kind=portfolio_text($input['kind']??'article',24);
    $summary=portfolio_text($input['summary']??'',600);$body=$input['body']??'';$status=portfolio_text($input['status']??'draft',20);
    if (mb_strlen($title)<3 || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$slug)) throw new InvalidArgumentException('Enter a title and a URL slug using lowercase letters, numbers and hyphens.');
    if (!isset(writing_kinds()[$kind]) || !in_array($status,['draft','published','archived'],true)) throw new InvalidArgumentException('Choose a valid writing type and publication status.');
    if (!is_string($body) || mb_strlen($body,'UTF-8')>200000 || strlen($body)>800000) throw new InvalidArgumentException('Writing can contain up to 200,000 characters.');
    if ($status==='published' && (mb_strlen($summary)<20 || mb_strlen(trim($body))<100)) throw new InvalidArgumentException('Before publishing, add an abstract of at least 20 characters and a body of at least 100 characters.');
    $tags=$input['tags']??[];$sources=$input['sources']??[];
    if (!is_array($tags) || !array_is_list($tags) || count($tags)>8 || !is_array($sources) || !array_is_list($sources) || count($sources)>20) throw new InvalidArgumentException('Use up to 8 tags and 20 references.');
    $cleanTags=[];foreach($tags as $tag) {$tag=portfolio_text($tag,32);if ($tag!=='' && !in_array($tag,$cleanTags,true)) $cleanTags[]=$tag;}
    $cleanSources=[];foreach($sources as $source) {
        if (!is_array($source)) throw new InvalidArgumentException('Each reference needs a title and URL.');
        $label=portfolio_text($source['title']??'',180);$url=portfolio_text($source['url']??'',1000);
        if ($label==='' || !writing_url($url)) throw new InvalidArgumentException('References need a title and a secure https URL or a link within this website.');
        $cleanSources[]=['title'=>$label,'url'=>$url];
    }
    return compact('title','slug','kind','summary','body','status')+['tags'=>json_encode($cleanTags,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),'sources'=>json_encode($cleanSources,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)];
}
function writing_record(array $row, bool $body=true): array {
    foreach(['id','version'] as $key) if(isset($row[$key]))$row[$key]=(int)$row[$key];
    $row['tags']=json_decode($row['tags']??'[]',true)?:[];$row['sources']=json_decode($row['sources']??'[]',true)?:[];
    if(isset($row['body'])) {$row['reading_minutes']=max(1,(int)ceil(preg_match_all('/\S+/u',$row['body'])/220));if(!$body)unset($row['body']);}
    if(isset($row['slug']))$row['url']='/writing/read.php?slug='.rawurlencode($row['slug']);
    return $row;
}
function writing_revision(PDO $db,int $id): void {
    $q=$db->prepare('SELECT * FROM portfolio_writing WHERE id=?');$q->execute([$id]);$row=$q->fetch();
    $q=$db->prepare('INSERT INTO portfolio_writing_revisions(post_id,version,snapshot) VALUES (?,?,?)');$q->execute([$id,$row['version'],json_encode($row,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
}
function writing_save(PDO $db,array $input): array {
    $post=writing_validate($input);$id=max(0,(int)($input['id']??0));$version=max(0,(int)($input['version']??0));
    $db->beginTransaction();
    if ($id) {
        $q=$db->prepare('SELECT slug,version,published_at FROM portfolio_writing WHERE id=? FOR UPDATE');$q->execute([$id]);$old=$q->fetch();
        if (!$old) {$db->rollBack();portfolio_json(404,['ok'=>false,'message'=>'That writing was not found.']);}
        if ((int)$old['version']!==$version) {$db->rollBack();portfolio_json(409,['ok'=>false,'message'=>'This writing changed in another editor. Download your draft, then reopen the latest version.']);}
        if ($old['published_at']!==null && $post['slug']!==$old['slug']) throw new InvalidArgumentException('The URL slug stays fixed after first publication so existing links keep working.');
        $q=$db->prepare("UPDATE portfolio_writing SET slug=?,kind=?,title=?,summary=?,tags=?,body=?,sources=?,status=?,version=version+1,published_at=IF(published_at IS NULL AND ?='published',UTC_TIMESTAMP(),published_at),updated_at=UTC_TIMESTAMP() WHERE id=?");
        $q->execute([$post['slug'],$post['kind'],$post['title'],$post['summary'],$post['tags'],$post['body'],$post['sources'],$post['status'],$post['status'],$id]);
    } else {
        $q=$db->prepare("INSERT INTO portfolio_writing(slug,kind,title,summary,tags,body,sources,status,published_at) VALUES (?,?,?,?,?,?,?,?,IF(?='published',UTC_TIMESTAMP(),NULL))");
        $q->execute([$post['slug'],$post['kind'],$post['title'],$post['summary'],$post['tags'],$post['body'],$post['sources'],$post['status'],$post['status']]);$id=(int)$db->lastInsertId();
    }
    writing_revision($db,$id);$db->commit();$q=$db->prepare('SELECT * FROM portfolio_writing WHERE id=?');$q->execute([$id]);return writing_record($q->fetch());
}

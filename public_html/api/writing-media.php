<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: private, no-store');header('X-Content-Type-Options: nosniff');header('X-Robots-Tag: noindex, nofollow');
require __DIR__.'/writing-store.php';
try {
    portfolio_admin_session();portfolio_owner_required();$db=portfolio_db();
    if(($_SERVER['REQUEST_METHOD']??'GET')==='GET'){
        $q=$db->prepare('SELECT id,original_name,mime,bytes FROM portfolio_writing_media WHERE post_id=? ORDER BY created_at DESC LIMIT 40');$q->execute([max(0,(int)($_GET['post_id']??0))]);
        portfolio_json(200,['ok'=>true,'items'=>$q->fetchAll()]);
    }
    if(($_SERVER['REQUEST_METHOD']??'GET')!=='POST')portfolio_json(405,['ok'=>false]);
    portfolio_verify_csrf($_POST['csrf']??null);
    $postId=max(0,(int)($_POST['post_id']??0));$q=$db->prepare('SELECT id FROM portfolio_writing WHERE id=?');$q->execute([$postId]);
    if(!$q->fetchColumn())throw new InvalidArgumentException('Save your writing before uploading an image or PDF.');
    $file=$_FILES['file']??null;
    if(!is_array($file)||!is_int($file['error'])||$file['error']!==UPLOAD_ERR_OK||!is_uploaded_file($file['tmp_name']))throw new InvalidArgumentException('Choose a valid image or PDF within the upload limit.');
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);$size=filesize($file['tmp_name']);
    $types=['image/png'=>'png','image/jpeg'=>'jpg','image/webp'=>'webp','application/pdf'=>'pdf'];
    if(!isset($types[$mime]) || $size===false || $size===0 || $size>($mime==='application/pdf'?20:5)*1024*1024)throw new InvalidArgumentException('Use PNG, JPEG or WebP up to 5 MB, or a PDF up to 20 MB.');
    if($mime==='image/webp' && !function_exists('imagewebp'))throw new InvalidArgumentException('This server supports PNG and JPEG uploads. Convert this WebP image to PNG or JPEG first.');
    $suffix=strtolower(pathinfo((string)$file['name'],PATHINFO_EXTENSION));
    if(!in_array($suffix,$mime==='image/jpeg'?['jpg','jpeg']:[$types[$mime]],true))throw new InvalidArgumentException('The file extension must match its actual image or PDF type.');
    $q=$db->prepare('SELECT COUNT(*) files,COALESCE(SUM(bytes),0) bytes FROM portfolio_writing_media WHERE post_id=?');$q->execute([$postId]);$usage=$q->fetch();
    if((int)$usage['files']>=40 || (int)$usage['bytes']+$size>100*1024*1024)throw new InvalidArgumentException('Each writing item can hold up to 40 files and 100 MB of attachments.');
    $directory=dirname(__DIR__,2).'/private/writing-media';
    if(!is_dir($directory)||is_link($directory))throw new RuntimeException('Private media storage is not configured.');
    $id=bin2hex(random_bytes(16));$filename=$id.'.'.$types[$mime];$target=$directory.'/'.$filename;
    if($mime==='application/pdf'){
        $start=file_get_contents($file['tmp_name'],false,null,0,5);if($start!=='%PDF-')throw new InvalidArgumentException('The PDF file could not be verified.');
        if(!move_uploaded_file($file['tmp_name'],$target))throw new RuntimeException('PDF storage failed.');
    }else{
        $dimensions=getimagesize($file['tmp_name']);
        if(!$dimensions || $dimensions[0]>4096 || $dimensions[1]>4096 || $dimensions[0]*$dimensions[1]>12000000)throw new InvalidArgumentException('Images must fit within 4096 × 4096 pixels and 12 megapixels.');
        $image=imagecreatefromstring((string)file_get_contents($file['tmp_name']));if(!$image)throw new InvalidArgumentException('The image could not be decoded.');
        imagealphablending($image,false);imagesavealpha($image,true);
        $saved=match($mime){'image/png'=>imagepng($image,$target,7),'image/jpeg'=>imagejpeg($image,$target,90),'image/webp'=>imagewebp($image,$target,88)};
        imagedestroy($image);if(!$saved)throw new RuntimeException('Image storage failed.');
    }
    chmod($target,0600);$bytes=filesize($target);$name=portfolio_text(basename((string)$file['name']),190);
    $q=$db->prepare('INSERT INTO portfolio_writing_media(id,post_id,filename,original_name,mime,bytes) VALUES (?,?,?,?,?,?)');$q->execute([$id,$postId,$filename,$name,$mime,$bytes]);
    portfolio_json(200,['ok'=>true,'asset'=>['id'=>$id,'original_name'=>$name,'mime'=>$mime,'bytes'=>$bytes,'url'=>'/api/writing-image.php?id='.$id]]);
}catch(InvalidArgumentException $e){portfolio_json(422,['ok'=>false,'message'=>$e->getMessage()]);}
catch(Throwable $e){if(isset($target)&&is_file($target))unlink($target);error_log('Portfolio writing upload failed.');portfolio_json(503,['ok'=>false,'message'=>'Upload is temporarily unavailable. Your writing is still saved.']);}

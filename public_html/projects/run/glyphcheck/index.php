<?php
declare(strict_types=1);
require __DIR__.'/challenge.php';

header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
session_name('glyphcheck_demo');
$directory = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/\\').'/';
session_set_cookie_params(['path'=>$directory, 'secure'=>isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'httponly'=>true, 'samesite'=>'Lax']);
session_start(['use_strict_mode'=>true]);
$_SESSION['csrf'] ??= bin2hex(random_bytes(24));
$_SESSION['challenges'] ??= [];
$challenges = &$_SESSION['challenges'];
$csrf = $_SESSION['csrf'];
$now = time();
function field(array $fields, string $key): string {
    return is_string($fields[$key] ?? null) ? $fields[$key] : '';
}

if (isset($_GET['image'])) {
    $item = $challenges[field($_GET, 'image')] ?? null;
    session_write_close();
    if (!$item || $item['expires'] <= $now) { http_response_code(410); exit; }
    header('Content-Type: image/png');
    echo $item['png'];
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($csrf, field($_POST, 'csrf'))) {
        http_response_code(403);
        exit('Your session changed. Reload the demo and try again.');
    }
    $previous = field($_POST, 'id');
    if (field($_POST, 'action') === 'verify') {
        $result = checkAnswer($challenges, $previous, field($_POST, 'answer'), $now);
        if ($result === 'verified') {
            $receipt = bin2hex(random_bytes(16));
            $_SESSION['receipt'] = $receipt;
            header('Location: ./?done='.$receipt, true, 303);
            exit;
        }
    } else {
        unset($challenges[$previous]);
        $result = 'fresh';
    }
    $id = issueChallenge($challenges, $now);
    $challenges[$id]['message'] = $result;
    header('Location: ./?view='.$id, true, 303);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    header('Allow: GET, HEAD, POST'); http_response_code(405); exit;
}
$receipt = field($_GET, 'done');
$verified = $receipt !== '' && hash_equals($_SESSION['receipt'] ?? '', $receipt);
$id = field($_GET, 'view');
$message = '';
if (!$verified) {
    if (!isset($challenges[$id]) || $challenges[$id]['expires'] <= $now) {
        $message = $id !== '' ? 'expired' : '';
        $id = issueChallenge($challenges, $now);
    } else {
        $message = $challenges[$id]['message'] ?? '';
    }
}
session_write_close();
?>
<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#142923">
<title>GlyphCheck CAPTCHA | Live demo by Lakshay Walia</title>
<link rel="canonical" href="https://lakshaywalia.com/projects/run/glyphcheck/">
<meta name="description" content="Read a six-character image and check your case-sensitive answer against the server.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Lakshay Walia">
<meta property="og:url" content="https://lakshaywalia.com/projects/run/glyphcheck/">
<meta property="og:title" content="GlyphCheck CAPTCHA | Live demo by Lakshay Walia">
<meta property="og:description" content="Read a six-character image and check your case-sensitive answer against the server.">
<meta property="og:image" content="https://lakshaywalia.com/projects/library/images/glyphcheck-captcha.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="GlyphCheck CAPTCHA | Live demo by Lakshay Walia">
<meta name="twitter:description" content="Read a six-character image and check your case-sensitive answer against the server.">
<meta name="twitter:image" content="https://lakshaywalia.com/projects/library/images/glyphcheck-captcha.jpg">
<link rel="stylesheet" href="./style.css">
</head><body>
<main>
<header class="mast"><span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>GlyphCheck</span><?php if ($directory === '/projects/run/glyphcheck/'): ?><a class="back" href="/projects/#project-glyphcheck-captcha">Back to rack</a><?php endif ?></header>
<section class="console" aria-labelledby="heading">
<?php if ($verified): ?>
<div class="success-sign" aria-hidden="true">✓</div>
<h1 id="heading">Match verified.</h1><p>You entered all six characters with the correct capitalization.</p>
<form method="post"><input type="hidden" name="csrf" value="<?= $csrf ?>"><button class="verify" name="action" value="new">Try another challenge <span aria-hidden="true">→</span></button></form>
<?php else: ?>
<h1 id="heading">Read the code.</h1><p>Enter the six characters exactly as shown. Uppercase and lowercase letters count as different characters.</p>
<?php if ($message === 'incorrect'): ?><p class="notice" role="status">That entry didn’t match. Try the new code below.</p>
<?php elseif ($message === 'expired'): ?><p class="notice" role="status">That code has expired or was already used. Here’s a fresh one.</p>
<?php elseif ($message === 'fresh'): ?><p class="sr" role="status">A new code is ready.</p><?php endif ?>
<form method="post" autocomplete="off">
<input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="id" value="<?= $id ?>">
<figure class="display"><img src="./?image=<?= $id ?>" alt="Six-character visual CAPTCHA challenge" width="480" height="146"></figure>
<div class="input-top"><label for="answer">Your answer</label><button class="refresh" form="refresh-form" name="action" value="new">↻ New code</button></div>
<input id="answer" name="answer" required maxlength="6" minlength="6" pattern="[A-Za-z0-9]{6}" title="Enter six uppercase letters, lowercase letters or digits" placeholder="Type the code" autocapitalize="none" spellcheck="false" autocomplete="off">
<button class="verify" name="action" value="verify">Verify answer <span aria-hidden="true">→</span></button>
</form><form id="refresh-form" method="post"><input type="hidden" name="csrf" value="<?= $csrf ?>"><input type="hidden" name="id" value="<?= $id ?>"></form><p class="expiry">Each code is valid for three minutes and one attempt.</p>
<?php endif ?>
</section>
</main></body></html>

<?php
// post.php
require 'db.php';

if (!isset($_GET['id']) || empty($_GET['id'])) {
    header("Location: index.php");
    exit;
}

$id = $_GET['id'];
$stmt = $pdo->prepare("SELECT * FROM journal_entries WHERE id = ?");
$stmt->execute([$id]);
$entry = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$entry) {
    die("Story not found. <a href='index.php'>Return to Khayal Gali</a>");
}

function getReadingTime($text) {
    $word_count = str_word_count(strip_tags($text));
    $minutes = ceil($word_count / 200); 
    return $minutes < 1 ? 1 : $minutes;
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($entry['title']) ?> - Khayal Gali</title>
    <base href="/projects/library/khayalgali/">
    <link href="https://fonts.googleapis.com/css2?family=Courier+Prime&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
    
    <style>
        :root { --bg-color: #F4ECD8; --text-color: #2B2B2B; --accent-color: #7a6e5d; --border-color: #d1c7b1; }
        [data-theme="dark"] { --bg-color: #1a1a1a; --text-color: #e4dccc; --accent-color: #a3967d; --border-color: #333; }
        body { background-color: var(--bg-color); color: var(--text-color); font-family: 'Courier Prime', monospace; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; transition: background-color 0.4s, color 0.4s; }
        
        .top-nav { padding: 20px; display: flex; justify-content: space-between; align-items: center; max-width: 800px; margin: 0 auto; }
        .back-link { color: var(--text-color); text-decoration: none; font-weight: bold; font-size: 1.1rem; border-bottom: 1px solid var(--text-color); }
        .theme-toggle { background: transparent; border: 1px solid var(--border-color); color: var(--text-color); font-family: 'Courier Prime', monospace; padding: 5px 15px; cursor: pointer; border-radius: 20px; font-size: 12px; }
        
        main { max-width: 750px; margin: 0 auto; padding: 40px 20px 80px; }
        .entry-meta { font-size: 0.9rem; color: var(--accent-color); display: block; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px; }
        .entry-category { background: var(--text-color); color: var(--bg-color); padding: 3px 10px; border-radius: 2px; font-size: 0.8rem; margin-right: 10px; }
        .entry-title { font-family: 'Playfair Display', serif; font-size: 2.8rem; margin: 0 0 30px 0; line-height: 1.2; border-bottom: 2px solid var(--border-color); padding-bottom: 20px; }
        .entry-content { font-size: 1.15rem; line-height: 1.8; white-space: pre-wrap; }
        
        .full-media { margin: 40px 0; text-align: center; }
        .full-media img, .full-media video { max-width: 100%; height: auto; border-radius: 4px; box-shadow: 2px 2px 0px rgba(0,0,0,0.1); }
        .full-media audio { width: 100%; outline: none; }
    </style>
</head>
<body>
    <div class="top-nav">
        <a href="index.php" class="back-link">&larr; Khayal Gali</a>
        <button class="theme-toggle" onclick="toggleTheme()">🌙 Night Mode</button>
    </div>

    <main>
        <span class="entry-meta">
            <span class="entry-category"><?= htmlspecialchars($entry['category'] ?? 'Thoughts') ?></span>
            <?= date('F j, Y', strtotime($entry['created_at'])) ?> • <?= getReadingTime($entry['content']) ?> min read
        </span>
        <h1 class="entry-title"><?= htmlspecialchars($entry['title']) ?></h1>
        
        <div class="entry-content"><?= htmlspecialchars($entry['content']) ?></div>

        <?php if (!empty($entry['media_path'])): ?>
            <div class="full-media">
                <?php if ($entry['media_type'] === 'image'): ?>
                    <img src="<?= htmlspecialchars($entry['media_path']) ?>" alt="Journal Image">
                <?php elseif ($entry['media_type'] === 'video'): ?>
                    <video controls playsinline><source src="<?= htmlspecialchars($entry['media_path']) ?>" type="video/mp4"></video>
                <?php elseif ($entry['media_type'] === 'audio'): ?>
                    <audio controls><source src="<?= htmlspecialchars($entry['media_path']) ?>" type="audio/mpeg"></audio>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </main>

    <script>
        function toggleTheme() {
            const body = document.body;
            const btn = document.querySelector('.theme-toggle');
            if (body.getAttribute('data-theme') === 'dark') {
                body.removeAttribute('data-theme');
                btn.innerHTML = '🌙 Night Mode';
                localStorage.setItem('theme', 'light');
            } else {
                body.setAttribute('data-theme', 'dark');
                btn.innerHTML = '☀️ Day Mode';
                localStorage.setItem('theme', 'dark');
            }
        }
        if (localStorage.getItem('theme') === 'dark') {
            document.body.setAttribute('data-theme', 'dark');
            document.querySelector('.theme-toggle').innerHTML = '☀️ Day Mode';
        }
    </script>
</body>
</html>
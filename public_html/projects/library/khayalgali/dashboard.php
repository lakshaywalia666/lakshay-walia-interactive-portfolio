<?php
// dashboard.php

require 'db.php';
$_SESSION['logged_in']=true;

// 1. SECURITY CHECK
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    header("Location: login.php");
    exit;
}

$message = '';
if (isset($_GET['msg']) && $_GET['msg'] == 'deleted') {
    $message = "Entry successfully deleted.";
}

// 2. HANDLE DAILY THOUGHT UPDATE (Saves to a fast text file)
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['update_thought'])) {
    $new_thought = htmlspecialchars($_POST['daily_thought']);
    $_SESSION['thought'] = $new_thought;
    $message = "Daily thought updated successfully!";
}

// Read current daily thought so the client can see what is currently live
$current_thought = $_SESSION['thought'] ?? 'A page a day is a journal.';

// 3. HANDLE NEW JOURNAL ENTRY PUBLISHING
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['publish_entry'])) {
    $title = htmlspecialchars($_POST['title']);
    $category = htmlspecialchars($_POST['category']); // New Category Field
    $content = htmlspecialchars($_POST['content']);
    $media_type = 'text';
    $media_path = null;

    if ($message === '') {
        $stmt = $pdo->prepare("INSERT INTO journal_entries (title, category, content, media_type, media_path) VALUES (?, ?, ?, ?, ?)");
        if ($stmt->execute([$title, $category, $content, $media_type, $media_path])) {
            $message = "Journal entry published successfully!";
        } else {
            $message = "Error: Could not save to the database.";
        }
    }
}

// 4. FETCH DATA FOR LISTS
$stmt_posts = $pdo->query("SELECT id, title, created_at FROM journal_entries ORDER BY created_at DESC");
$entries = $stmt_posts->fetchAll(PDO::FETCH_ASSOC);

$stmt_msgs = $pdo->query("SELECT * FROM contact_messages ORDER BY created_at DESC");
$messages = $stmt_msgs->fetchAll(PDO::FETCH_ASSOC);
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Writer's Dashboard - Khayal Gali</title>
    <style>
        body { background-color: #F4ECD8; color: #2B2B2B; font-family: 'Courier Prime', monospace; padding: 20px; }
        .container { max-width: 800px; margin: 40px auto; background: #FAF6EE; padding: 40px; border: 1px solid #555; box-shadow: 5px 5px 0px #2B2B2B; }
        h1, h2 { font-family: 'Playfair Display', serif; border-bottom: 2px solid #2B2B2B; padding-bottom: 10px; }
        label { font-weight: bold; margin-top: 20px; display: block; }
        input[type="text"], select, textarea { width: 100%; padding: 10px; margin-top: 5px; font-family: 'Courier Prime', monospace; background: transparent; border: 1px solid #888; box-sizing: border-box; font-size: 16px; }
        textarea { height: 200px; resize: vertical; line-height: 1.6; }
        .file-upload { margin-top: 20px; padding: 15px; border: 1px dashed #888; background: #EFE8D3; }
        button { margin-top: 20px; background: #2B2B2B; color: #F4ECD8; padding: 15px 30px; border: none; font-family: 'Courier Prime', monospace; font-size: 18px; cursor: pointer; transition: 0.2s; }
        button:hover { background: #555; }
        .message { padding: 15px; margin-bottom: 20px; border: 1px solid #2B2B2B; background: #e0f2f1; color: #004d40; font-weight: bold;}
        .nav-links { float: right; margin-top: 10px; }
        .nav-links a { color: #d32f2f; text-decoration: none; font-weight: bold; margin-left: 15px; }
        
        /* Highlighted Box for Daily Thought */
        .thought-box { background: #e8ded1; padding: 20px; border: 1px solid #2B2B2B; margin-bottom: 40px; }
        .thought-box textarea { height: 80px; }
        
        .post-list { margin-top: 50px; border-top: 2px dashed #888; padding-top: 20px; }
        .post-item { display: flex; justify-content: space-between; align-items: center; padding: 15px 0; border-bottom: 1px solid #ccc; }
        .delete-btn { background: #d32f2f; color: white; padding: 5px 10px; text-decoration: none; font-size: 14px; }
        .letter-box { background: #EFE8D3; padding: 15px; margin-bottom: 15px; border: 1px solid #888; }
        .letter-header { font-weight: bold; border-bottom: 1px dashed #888; padding-bottom: 5px; margin-bottom: 10px; }
    </style>
    <link href="https://fonts.googleapis.com/css2?family=Courier+Prime&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
</head>
<body>

    <div class="container">
        <div class="nav-links">
            <a href="./" style="color: #2B2B2B;">Read journal</a>
            <a href="./">Close Desk (Logout)</a>
        </div>
        <h1>Writer's Desk</h1>

        <?php if ($message): ?><div class="message"><?= $message ?></div><?php endif; ?>

        <div class="thought-box">
            <h2 style="margin-top:0; font-size: 1.5rem;">Pinned Daily Thought</h2>
            <form method="POST">
                <textarea name="daily_thought" required placeholder="Write a short thought for today..."><?= $current_thought ?></textarea>
                <button type="submit" name="update_thought" style="padding: 10px 20px; font-size: 16px;">Update Live Thought</button>
            </form>
        </div>

        <h2>Write a New Entry</h2>
        <form method="POST" enctype="multipart/form-data">
            <label>Entry Title</label>
            <input type="text" name="title" required placeholder="A thought for today...">

            <label>Category</label>
            <select name="category" required>
                <option value="Story">Story</option>
                <option value="Poetry">Poetry</option>
                <option value="Thoughts">Thoughts</option>
                <option value="Musings">Musings</option>
            </select>

            <label>Your Feelings & Words</label>
            <textarea name="content" required placeholder="Type your story here..."></textarea>

            

            <button type="submit" name="publish_entry">Publish to Khayal Gali</button>
        </form>

        <div class="post-list">
            <h2>Manage Past Entries</h2>
            <?php foreach ($entries as $entry): ?>
                <div class="post-item">
                    <span><strong><?= htmlspecialchars($entry['title']) ?></strong> (<?= date('M j, Y', strtotime($entry['created_at'])) ?>)</span>
                    <a href="delete.php?id=<?= $entry['id'] ?>" class="delete-btn" onclick="return confirm('Delete this post permanently?');">Delete</a>
                </div>
            <?php endforeach; ?>
        </div>

        <div class="post-list">
            <h2>Letters from Readers</h2>
            <?php foreach ($messages as $msg): ?>
                <div class="letter-box">
                    <div class="letter-header">From: <?= htmlspecialchars($msg['sender_name']) ?> <span style="float:right; font-size:12px; font-weight:normal;"><?= date('M j - g:i A', strtotime($msg['created_at'])) ?></span></div>
                    <div style="white-space: pre-wrap;"><?= htmlspecialchars($msg['message_text']) ?></div>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</body>
</html>
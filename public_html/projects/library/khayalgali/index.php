<?php
// index.php
require 'db.php';

$contact_status = '';

// 1. Handle Contact Form Submission
if ($_SERVER["REQUEST_METHOD"] == "POST" && isset($_POST['submit_contact'])) {
    $name = htmlspecialchars($_POST['name']);
    $email = htmlspecialchars($_POST['email']);
    $message = htmlspecialchars($_POST['message']);
    
    $stmt = $pdo->prepare("INSERT INTO contact_messages (sender_name, sender_email, message_text) VALUES (?, ?, ?)");
    if ($stmt->execute([$name, $email, $message])) {
        $contact_status = "Your letter has been safely delivered.";
    } else {
        $contact_status = "The wind carried your letter away. Please try again.";
    }
}

// 2. Fetch all journal entries
try {
    $stmt = $pdo->query("SELECT * FROM journal_entries ORDER BY created_at DESC");
    $entries = $stmt->fetchAll(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    die("Could not fetch entries.");
}

// 3. Fetch the Daily Thought
$daily_thought = $_SESSION['thought'] ?? 'A page a day is a journal.';

// Helper Functions
function getGlimpse($text, $length = 180) {
    if (mb_strlen($text) > $length) { return mb_substr($text, 0, $length) . '...'; }
    return $text;
}
function getReadingTime($text) {
    $word_count = str_word_count(strip_tags($text));
    $minutes = ceil($word_count / 200); return $minutes < 1 ? 1 : $minutes;
}

// Extract unique categories for the sorter menu
$categories = [];
foreach ($entries as $entry) {
    $cat = $entry['category'] ?? 'Thoughts';
    if (!in_array($cat, $categories)) {
        $categories[] = $cat;
    }
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    
    <title>KhayalGali | Live demo by Lakshay Walia</title>
<link rel="canonical" href="https://lakshaywalia.com/projects/library/khayalgali/">
<meta name="description" content="Read the sample journal or publish a text entry to your own demo session.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Lakshay Walia">
<meta property="og:url" content="https://lakshaywalia.com/projects/library/khayalgali/">
<meta property="og:title" content="KhayalGali | Live demo by Lakshay Walia">
<meta property="og:description" content="Read the sample journal or publish a text entry to your own demo session.">
<meta property="og:image" content="https://lakshaywalia.com/projects/library/images/khayalgali-journal-publishing.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="KhayalGali | Live demo by Lakshay Walia">
<meta name="twitter:description" content="Read the sample journal or publish a text entry to your own demo session.">
<meta name="twitter:image" content="https://lakshaywalia.com/projects/library/images/khayalgali-journal-publishing.jpg">
    <link href="https://fonts.googleapis.com/css2?family=Courier+Prime&family=Playfair+Display:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
    
    <style>
        /* 60FPS Smooth Vintage Mobile Styling & Theme Variables */
        :root { 
            --bg-color: #F4ECD8; 
            --text-color: #2B2B2B; 
            --accent-color: #7a6e5d; 
            --border-color: #d1c7b1; 
            --highlight-bg: rgba(122, 110, 93, 0.1); 
        }
        [data-theme="dark"] { 
            --bg-color: #1a1a1a; 
            --text-color: #e4dccc; 
            --accent-color: #a3967d; 
            --border-color: #333; 
            --highlight-bg: rgba(163, 150, 125, 0.1); 
        }
        
        body { background-color: var(--bg-color); color: var(--text-color); font-family: 'Courier Prime', monospace; margin: 0; padding: 0; transition: background-color 0.4s, color 0.4s; }
        
        header { text-align: center; padding: 40px 20px 20px; }
        header h1 { font-family: 'Playfair Display', serif; font-size: 3rem; margin: 0; }
        header p { color: var(--accent-color); font-size: 1.1rem; margin-top: 10px; }
        
        .top-nav { text-align: right; padding: 20px 20px 0; }
        .theme-toggle { background: transparent; border: 1px solid var(--border-color); color: var(--text-color); padding: 5px 15px; cursor: pointer; border-radius: 20px; font-family: 'Courier Prime'; transition: 0.2s;}
        
        main { max-width: 680px; margin: 0 auto; padding: 0 20px 80px; }

        /* --- THE DAILY THOUGHT STYLING --- */
        .daily-thought-container {
            background: var(--highlight-bg);
            border-left: 4px solid var(--accent-color);
            padding: 30px 30px 25px;
            margin-bottom: 50px;
            position: relative;
            font-size: 1.25rem;
            line-height: 1.6;
            font-style: italic;
            border-radius: 0 8px 8px 0;
        }
        .daily-thought-label {
            position: absolute;
            top: -12px;
            left: 20px;
            background: var(--bg-color);
            padding: 0 10px;
            font-size: 0.85rem;
            font-weight: bold;
            color: var(--accent-color);
            text-transform: uppercase;
            letter-spacing: 1px;
            transition: background-color 0.4s;
        }
        
        /* --- CATEGORY MENU (TOP SORTER) --- */
        .category-sorter { text-align: center; margin-bottom: 40px; overflow-x: auto; white-space: nowrap; padding-bottom: 10px; }
        .cat-btn { background: transparent; border: 1px solid var(--border-color); color: var(--text-color); padding: 8px 16px; margin: 0 5px; cursor: pointer; font-family: 'Courier Prime', monospace; border-radius: 20px; transition: 0.2s; font-size: 1rem;}
        .cat-btn.active, .cat-btn:hover { background: var(--text-color); color: var(--bg-color); }

        /* The Clickable Glimpse Cards */
        .entry-link { text-decoration: none; color: inherit; display: block; }
        article.entry { margin-bottom: 40px; padding: 20px 0; border-bottom: 1px dashed var(--border-color); transition: transform 0.2s ease; }
        article.entry:active { transform: scale(0.98); }
        article.entry:last-child { border-bottom: none; }

        .entry-meta { font-size: 0.9rem; color: var(--accent-color); display: block; margin-bottom: 10px; text-transform: uppercase; }
        .entry-cat-badge { font-weight: bold; color: var(--text-color); margin-right: 8px; }
        .entry-title { font-family: 'Playfair Display', serif; font-size: 1.8rem; margin: 0 0 10px 0; }
        .entry-glimpse { font-size: 1.1rem; line-height: 1.6; opacity: 0.9; }
        .read-more { display: inline-block; margin-top: 10px; font-weight: bold; color: var(--accent-color); border-bottom: 1px solid var(--accent-color); }
        .media-indicator { font-size: 0.9rem; color: var(--accent-color); font-style: italic; margin-top: 10px; }

        /* Contact Modal Styles */
        .modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.85); display: flex; justify-content: center; align-items: center; opacity: 0; pointer-events: none; transition: opacity 0.3s ease; z-index: 1000; padding: 20px; box-sizing: border-box; }
        .modal-overlay.active { opacity: 1; pointer-events: auto; }
        .modal-box { background: var(--bg-color); color: var(--text-color); width: 100%; max-width: 450px; border-radius: 8px; padding: 40px; position: relative; transform: translateY(20px); transition: transform 0.3s ease; border: 1px solid var(--border-color); }
        .modal-overlay.active .modal-box { transform: translateY(0); }
        .close-btn { position: absolute; top: 15px; right: 20px; font-size: 24px; cursor: pointer; color: var(--text-color); background: transparent; border: none; }
        .contact-btn { position: fixed; bottom: 30px; right: 30px; background: var(--text-color); color: var(--bg-color); border: none; padding: 15px 25px; font-family: 'Courier Prime', monospace; font-size: 16px; cursor: pointer; border-radius: 4px; z-index: 100; box-shadow: 2px 2px 10px rgba(0,0,0,0.2); }
        .modal-box input, .modal-box textarea { width: 100%; padding: 10px; margin-top: 5px; font-family: 'Courier Prime', monospace; background: transparent; border: 1px solid var(--border-color); color: var(--text-color); box-sizing: border-box; }
        .modal-box textarea { height: 120px; resize: vertical; }
        .modal-box button { margin-top: 20px; background: var(--text-color); color: var(--bg-color); padding: 12px; width: 100%; border: none; font-family: 'Courier Prime', monospace; cursor: pointer; }
        .status-msg { text-align: center; color: var(--bg-color); background: var(--text-color); padding: 10px; }
    </style>
</head>
<body>

    <?php if ($contact_status): ?>
        <div class="status-msg"><?= $contact_status ?></div>
    <?php endif; ?>

    <div class="top-nav">
        <button class="theme-toggle" onclick="toggleTheme()">🌙 Night Mode</button>
    </div>

    <header>
        <h1>Khayal Gali</h1>
        <p>A collection of thoughts, feelings, and moments.</p>
    </header>

    <main>
        <?php if (!empty($daily_thought)): ?>
        <div class="daily-thought-container">
            <span class="daily-thought-label">Aaj Ka Khayal</span>
            <?= nl2br($daily_thought) ?>
        </div>
        <?php endif; ?>

        <div class="category-sorter" id="sorter">
            <button class="cat-btn active" onclick="filterCategory('All', this)">All</button>
            <button class="cat-btn" onclick="filterCategory('Story', this)">Story</button>
            <button class="cat-btn" onclick="filterCategory('Poetry', this)">Poetry</button>
            <button class="cat-btn" onclick="filterCategory('Thoughts', this)">Thoughts</button>
            <button class="cat-btn" onclick="filterCategory('Musings', this)">Musings</button>
        </div>

        <div id="story-list">
            <?php if (count($entries) > 0): ?>
                <?php foreach ($entries as $entry): ?>
                    <a href="post.php?id=<?= $entry['id'] ?>" class="entry-link" data-category="<?= htmlspecialchars($entry['category'] ?? 'Thoughts') ?>">
                        <article class="entry">
                            <span class="entry-meta">
                                <span class="entry-cat-badge"><?= htmlspecialchars($entry['category'] ?? 'Thoughts') ?></span>
                                <?= date('F j, Y', strtotime($entry['created_at'])) ?> • <?= getReadingTime($entry['content']) ?> min read
                            </span>
                            <h2 class="entry-title"><?= htmlspecialchars($entry['title']) ?></h2>
                            <div class="entry-glimpse"><?= htmlspecialchars(getGlimpse($entry['content'])) ?></div>
                            <?php if (!empty($entry['media_path'])): ?>
                                <div class="media-indicator">[ Contains <?= ucfirst($entry['media_type']) ?> ]</div>
                            <?php endif; ?>
                            <span class="read-more">Read Letter &rarr;</span>
                        </article>
                    </a>
                <?php endforeach; ?>
            <?php else: ?>
                <p style="text-align: center; color: var(--accent-color);">The desk is empty. No thoughts have been written yet.</p>
            <?php endif; ?>
        </div>
    </main>

    <button class="contact-btn" onclick="toggleContact()">Send a Letter</button>

    <div class="modal-overlay" id="contactModal">
        <div class="modal-box">
            <button class="close-btn" onclick="toggleContact()">&#10005;</button>
            <h2 style="font-family: 'Playfair Display', serif; border-bottom: 2px solid var(--text-color); padding-bottom: 10px; margin-top: 0;">Write to Khayal Gali</h2>
            <form method="POST">
                <label style="font-weight: bold; margin-top: 15px; display: block;">Your Name</label>
                <input type="text" name="name" required placeholder="Writer">
                <label style="font-weight: bold; margin-top: 15px; display: block;">Your Email</label>
                <input type="email" name="email" required placeholder="writer@example.com">
                <label style="font-weight: bold; margin-top: 15px; display: block;">Your Message</label>
                <textarea name="message" required placeholder="Your words here..."></textarea>
                <button type="submit" name="submit_contact">Deliver Letter</button>
            </form>
        </div>
    </div>

    <script>
        // --- INSTANT CATEGORY FILTER LOGIC ---
        function filterCategory(category, btnElement) {
            const buttons = document.querySelectorAll('.cat-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
            btnElement.classList.add('active');

            const posts = document.querySelectorAll('.entry-link');
            posts.forEach(post => {
                if (category === 'All' || post.getAttribute('data-category') === category) {
                    post.style.display = 'block';
                } else {
                    post.style.display = 'none';
                }
            });
        }

        // --- CONTACT MODAL LOGIC ---
        function toggleContact() {
            const modal = document.getElementById('contactModal');
            modal.classList.toggle('active');
            document.body.style.overflow = modal.classList.contains('active') ? 'hidden' : '';
        }

        // --- NIGHT MODE LOGIC ---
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
<p style="text-align:center"><a href="dashboard.php">Open the demo editor</a></p></body>
</html>
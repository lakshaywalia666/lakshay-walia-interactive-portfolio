<?php
// delete.php

require 'db.php';
$_SESSION['logged_in']=true;

// Security check
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    header("Location: login.php");
    exit;
}

if (isset($_GET['id'])) {
    $id = $_GET['id'];

    // 1. Find the file associated with this post so we can delete it from the server
    $stmt = $pdo->prepare("SELECT media_path FROM journal_entries WHERE id = ?");
    $stmt->execute([$id]);
    $entry = $stmt->fetch();

    if ($entry && !empty($entry['media_path'])) {
        // If a file exists on the server, delete it
        if (file_exists($entry['media_path'])) {
            unlink($entry['media_path']); 
        }
    }

    // 2. Delete the post from the database
    $stmt = $pdo->prepare("DELETE FROM journal_entries WHERE id = ?");
    $stmt->execute([$id]);
}

// Send them back to the dashboard
header("Location: dashboard.php?msg=deleted");
exit;
?>
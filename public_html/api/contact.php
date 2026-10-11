<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function clean_text(mixed $value, int $maxLength): string
{
    if (!is_scalar($value) && $value !== null) respond(422, ['ok'=>false,'message'=>'Please use text values in the form.']);
    $text = trim((string) $value);
    $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text) ?? '';
    return mb_substr($text, 0, $maxLength, 'UTF-8');
}

function make_public_id(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);

    return sprintf(
        '%s-%s-%s-%s-%s',
        substr($hex, 0, 8),
        substr($hex, 8, 4),
        substr($hex, 12, 4),
        substr($hex, 16, 4),
        substr($hex, 20)
    );
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'message' => 'Only secure form submissions are accepted.']);
}

$contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($contentLength > 25000) {
    respond(413, ['ok' => false, 'message' => 'This inquiry is too large. Please shorten the message.']);
}

$fetchSite = strtolower((string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''));
if ($fetchSite !== '' && !in_array($fetchSite, ['same-origin', 'same-site', 'none'], true)) {
    respond(403, ['ok' => false, 'message' => 'This request could not be verified.']);
}

$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin !== '') {
    $originHost = strtolower((string) parse_url($origin, PHP_URL_HOST));
    $requestHost = strtolower(explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]);
    if ($originHost === '' || !hash_equals($requestHost, $originHost)) {
        respond(403, ['ok' => false, 'message' => 'This request could not be verified.']);
    }
}

if (clean_text($_POST['website'] ?? '', 200) !== '') {
    respond(200, ['ok' => true, 'message' => 'Thank you. Your inquiry has been received.']);
}

$startedAt = filter_var($_POST['started_at'] ?? null, FILTER_VALIDATE_INT);
$elapsed = $startedAt ? time() - (int) $startedAt : 0;
if ($elapsed < 3 || $elapsed > 7200) {
    respond(422, ['ok' => false, 'message' => 'Please refresh the page and try the form again.']);
}

$name = clean_text($_POST['name'] ?? '', 120);
$email = strtolower(clean_text($_POST['email'] ?? '', 190));
$phone = clean_text($_POST['phone'] ?? '', 40);
$scope = clean_text($_POST['scope'] ?? '', 160);
$message = clean_text($_POST['message'] ?? '', 5000);
$sourcePage = clean_text($_POST['source_page'] ?? '/', 255);
$projectId = clean_text($_POST['project_id'] ?? '', 100);
$projectName = '';
require __DIR__ . '/portfolio-store.php';
$timeline = clean_text($_POST['timeline'] ?? '', 64);
$budget = clean_text($_POST['budget'] ?? '', 64);
$requirements = clean_text($_POST['requirements'] ?? $message, 5000);
if (!in_array($timeline, portfolio_timelines(), true) || !in_array($budget, portfolio_budgets(), true)) {
    respond(422, ['ok'=>false,'message'=>'Please choose a valid timeline and optional budget.']);
}
if (mb_strlen($requirements, 'UTF-8') < 20) respond(422, ['ok'=>false,'message'=>'Please describe your requirements in a little more detail.']);

$allowedScopes = [
    'Buy an existing project',
    'Buy software',
    'Source access enquiry',
    'Custom software development',
    'Infrastructure & cloud setup',
    'Full-time engineering role',
    'Freelance project',
    'Contract or consulting work',
    'Collaboration or other opportunity',
    'AWS architecture & hardening',
    'Container platform packaging',
    'Kubernetes & GitOps',
    'AI model training, RAG & MLOps',
    'Reliability or recovery planning',
    'Something else',
];

if (mb_strlen($name, 'UTF-8') < 2) {
    respond(422, ['ok' => false, 'message' => 'Please enter your name.']);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['ok' => false, 'message' => 'Please enter a valid email address.']);
}

if ($phone !== '' && !preg_match('/^[0-9+().\-\s]{7,40}$/', $phone)) {
    respond(422, ['ok' => false, 'message' => 'Please check the optional phone number.']);
}

if (!in_array($scope, $allowedScopes, true)) {
    respond(422, ['ok' => false, 'message' => 'Please select a valid opportunity type.']);
}

if (mb_strlen($message, 'UTF-8') < 20) {
    respond(422, ['ok' => false, 'message' => 'Please add a little more detail about the project.']);
}

if ($projectId !== '') {
    $catalog = json_decode((string) file_get_contents(dirname(__DIR__) . '/data/projects.json'), true);
    foreach (is_array($catalog) ? $catalog : [] as $project) {
        if (($project['id'] ?? '') === $projectId) {
            $projectName = (string) $project['name'];
            break;
        }
    }
    if ($projectName === '') {
        respond(422, ['ok' => false, 'message' => 'Please select a project from the collection.']);
    }
    $message = 'Project: ' . $projectName . ' (' . $projectId . ")\n\n" . mb_substr($message, 0, 4700, 'UTF-8');
}

$config = [
    'db_host' => getenv('LW_DB_HOST') ?: '',
    'db_name' => getenv('LW_DB_NAME') ?: '',
    'db_user' => getenv('LW_DB_USER') ?: '',
    'db_password' => getenv('LW_DB_PASSWORD') ?: '',
    'hash_salt' => getenv('LW_CONTACT_HASH_SALT') ?: '',
    'to_email' => getenv('LW_CONTACT_TO') ?: 'hellolakshaywalia@gmail.com',
    'from_email' => getenv('LW_CONTACT_FROM') ?: 'website@lakshaywalia.com',
];

$configFile = dirname(__DIR__, 2)
    . DIRECTORY_SEPARATOR . 'private'
    . DIRECTORY_SEPARATOR . 'contact-config.php';
if (is_file($configFile)) {
    $fileConfig = require $configFile;
    if (is_array($fileConfig)) {
        $config = array_merge($config, $fileConfig);
    }
}

foreach (['db_host', 'db_name', 'db_user', 'db_password', 'hash_salt'] as $requiredKey) {
    if (trim((string) ($config[$requiredKey] ?? '')) === '') {
        error_log('Contact form configuration is incomplete: ' . $requiredKey);
        respond(503, [
            'ok' => false,
            'message' => 'The secure contact service is being configured. Please email hellolakshaywalia@gmail.com.',
        ]);
    }
}

$ipAddress = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
$ipHash = hash_hmac('sha256', $ipAddress, (string) $config['hash_salt']);
$userAgent = clean_text($_SERVER['HTTP_USER_AGENT'] ?? '', 500);
$publicId = make_public_id();
$notified = false;

try {
    $dsn = sprintf(
        'mysql:host=%s;dbname=%s;charset=utf8mb4',
        (string) $config['db_host'],
        (string) $config['db_name']
    );
    $pdo = new PDO(
        $dsn,
        (string) $config['db_user'],
        (string) $config['db_password'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    $rateStatement = $pdo->prepare(
        'SELECT COUNT(*) FROM contact_submissions
         WHERE ip_hash = :ip_hash
           AND created_at >= (UTC_TIMESTAMP() - INTERVAL 15 MINUTE)'
    );
    $rateStatement->execute(['ip_hash' => $ipHash]);
    if ((int) $rateStatement->fetchColumn() >= 5) {
        respond(429, [
            'ok' => false,
            'message' => 'Too many recent inquiries. Please wait 15 minutes or email Lakshay directly.',
        ]);
    }

    $pdo->beginTransaction();
    $insert = $pdo->prepare(
        'INSERT INTO contact_submissions
            (public_id, name, email, phone, scope, message, source_page, status, ip_hash, user_agent, created_at)
         VALUES
            (:public_id, :name, :email, :phone, :scope, :message, :source_page, :status, :ip_hash, :user_agent, UTC_TIMESTAMP())'
    );
    $insert->execute([
        'public_id' => $publicId,
        'name' => $name,
        'email' => $email,
        'phone' => $phone !== '' ? $phone : null,
        'scope' => $scope,
        'message' => $message,
        'source_page' => $sourcePage,
        'status' => 'new',
        'ip_hash' => $ipHash,
        'user_agent' => $userAgent,
    ]);
    $details = $pdo->prepare('INSERT INTO portfolio_inquiry_details(public_id,project_id,requirements,timeline,budget,notes) VALUES (?,?,?,?,?,?)');
    $details->execute([$publicId,$projectId,$requirements,$timeline,$budget,'']);
    $pdo->commit();

    $mailSubject = 'Website inquiry: ' . $scope;
    $mailBody = implode("\r\n", [
        'New portfolio inquiry',
        '',
        'Reference: ' . $publicId,
        'Name: ' . $name,
        'Email: ' . $email,
        'Phone: ' . ($phone !== '' ? $phone : 'Not provided'),
        'Project type: ' . $scope,
        'Project: ' . ($projectName ?: 'New or unspecified project'),
        'Preferred timeline: ' . ($timeline ?: 'Not specified'),
        'Planning budget: ' . ($budget ?: 'Not specified'),
        '',
        'Message:',
        $message,
        '',
        'Submitted: ' . gmdate('Y-m-d H:i:s') . ' UTC',
    ]);
    $mailHeaders = implode("\r\n", [
        'From: Lakshay Walia Website <' . (string) $config['from_email'] . '>',
        'Reply-To: ' . $email,
        'Content-Type: text/plain; charset=UTF-8',
        'X-Mailer: PHP/' . PHP_VERSION,
    ]);

    $notified = @mail(
        (string) $config['to_email'],
        $mailSubject,
        wordwrap($mailBody, 78),
        $mailHeaders
    );

    if ($notified) {
        $notificationUpdate = $pdo->prepare(
            'UPDATE contact_submissions SET notified_at = UTC_TIMESTAMP() WHERE public_id = :public_id'
        );
        $notificationUpdate->execute(['public_id' => $publicId]);
    }
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Contact form failure [' . $publicId . ']: ' . $exception->getMessage());
    respond(503, [
        'ok' => false,
        'message' => 'The secure form is temporarily unavailable. Please email hellolakshaywalia@gmail.com.',
    ]);
}

respond(201, [
    'ok' => true,
    'reference' => $publicId,
    'message' => $notified
        ? 'Thank you. Your inquiry has been saved and Lakshay has been notified.'
        : 'Thank you. Your inquiry has been saved. Email notification is pending, and Lakshay will review it directly.',
]);

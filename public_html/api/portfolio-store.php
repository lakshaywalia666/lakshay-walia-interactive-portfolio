<?php
declare(strict_types=1);

function portfolio_config(): array {
    $config = [
        'db_host' => getenv('LW_DB_HOST') ?: '', 'db_name' => getenv('LW_DB_NAME') ?: '',
        'db_user' => getenv('LW_DB_USER') ?: '', 'db_password' => getenv('LW_DB_PASSWORD') ?: '',
        'hash_salt' => getenv('LW_CONTACT_HASH_SALT') ?: '',
    ];
    $path = dirname(__DIR__, 2) . '/private/contact-config.php';
    if (is_file($path)) $config = array_merge($config, require $path);
    return $config;
}
function portfolio_db(): PDO {
    $c = portfolio_config();
    foreach (['db_host','db_name','db_user','db_password','hash_salt'] as $key) {
        if (($c[$key] ?? '') === '') throw new RuntimeException('Portfolio storage is not configured.');
    }
    return new PDO('mysql:host='.$c['db_host'].';dbname='.$c['db_name'].';charset=utf8mb4', $c['db_user'], $c['db_password'], [PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES=>false]);
}
function portfolio_text(mixed $value, int $limit): string {
    if (!is_scalar($value) && $value !== null) throw new InvalidArgumentException('Please use text values.');
    return mb_substr(trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u','',(string)$value) ?? ''),0,$limit,'UTF-8');
}
function portfolio_timelines(): array { return ['', 'Exploring options', 'Within 2 weeks', '1–2 months', '3–6 months', 'Flexible']; }
function portfolio_budgets(): array { return ['', 'Prefer to discuss', 'Under ₹25,000', '₹25,000–₹75,000', '₹75,000–₹2,00,000', '₹2,00,000+']; }
function portfolio_json(int $code, array $payload): never {
    http_response_code($code); echo json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit;
}

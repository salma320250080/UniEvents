<?php
// Shared helpers: session, JSON input/output and access control.
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/validation.php';

date_default_timezone_set(config()['timezone']);
ini_set('display_errors', '0');

set_exception_handler(function (Throwable $e) {
    error_log((string) $e);
    $msg = $e instanceof PDOException ? 'Database error. Is MySQL running? Check includes/config.php.' : 'Server error.';
    send(['error' => $msg], 500);
});

session_name('unievents_sid');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
ini_set('session.use_strict_mode', '1');
session_start();

function send($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP);
    exit;
}

function fail(string $message, int $code = 400, array $extra = []): void {
    send(['error' => $message] + $extra, $code);
}

// Allow only the given HTTP method. POST requests must be JSON, which other sites cannot send (CSRF protection).
function require_method(string $method): void {
    if ($_SERVER['REQUEST_METHOD'] !== $method) fail('Method not allowed.', 405);
    if ($method === 'POST' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('JSON expected.', 415);
}

// Parse the JSON request body safely
function input(): array {
    $data = json_decode(file_get_contents('php://input', false, null, 0, 100000), true, 8);
    if (!is_array($data)) fail('Invalid JSON.');
    return $data;
}

function current_user(): ?array {
    if (empty($_SESSION['uid'])) return null;
    $u = run('SELECT id,name,email,role,faculty,year FROM users WHERE id=?', [$_SESSION['uid']])->fetch();
    if (!$u) return null;
    $u['id'] = (int) $u['id'];
    return $u;
}

function require_login(string ...$roles): array {
    $u = current_user();
    if (!$u) fail('Please log in first.', 401);
    if ($roles && !in_array($u['role'], $roles, true)) fail('You are not allowed to do this.', 403);
    return $u;
}

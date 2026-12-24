<?php
// Accounts: me | setup | register | verify | resend | login | logout
require __DIR__ . '/../includes/helpers.php';
require __DIR__ . '/../includes/mailer.php';

function start_login(int $id): void {
    session_regenerate_id(true);
    $_SESSION['uid'] = $id;
    send(['user' => current_user()]);
}

function has_admin(): bool {
    return (bool) run("SELECT 1 FROM users WHERE role='admin' LIMIT 1")->fetchColumn();
}

// Returns the clean account data, or stops with the field errors
function checked_account(array $b, string $role): array {
    $errors = validate_account($b, $role === 'student');
    $email = strtolower(field($b, 'email'));
    if (!isset($errors['email']) && email_taken($email)) $errors['email'] = 'This email is already registered.';
    if ($errors) fail('Please fix the errors.', 400, ['errors' => $errors]);
    return [
        'name' => field($b, 'name'), 'email' => $email, 'hash' => password_hash($b['pass'], PASSWORD_DEFAULT), 'role' => $role,
        'faculty' => $role === 'student' ? field($b, 'faculty') : '-', 'year' => $role === 'student' ? field($b, 'year') : '-',
    ];
}

function email_taken(string $email): bool {
    return (bool) run('SELECT 1 FROM users WHERE email=?', [$email])->fetchColumn();
}

function save_account(array $a): void {
    run('INSERT INTO users (name,email,password_hash,role,faculty,year) VALUES (?,?,?,?,?,?)',
        [$a['name'], $a['email'], $a['hash'], $a['role'], $a['faculty'], $a['year']]);
    start_login((int) db()->lastInsertId());
}

// Email a new 6-digit code. The waiting account stays in this visitor's session until the code is entered.
function send_code(array $account): void {
    limit_attempts('code ' . $account['email'], 3);              // per mailbox
    limit_attempts('code-ip ' . ($_SERVER['REMOTE_ADDR'] ?? ''), 20);
    $code = (string) random_int(100000, 999999);
    $text = "Your UniEvents verification code is: $code\n\nIt expires in 10 minutes. If you did not ask for it, ignore this message.";
    if (!send_mail($account['email'], 'UniEvents verification code', $text)) {
        fail('Could not send the verification email. Check includes/mail.local.php and the internet connection.', 503);
    }
    $_SESSION['pending'] = $account + ['code' => password_hash($code, PASSWORD_DEFAULT), 'expires' => time() + 600, 'tries' => 0];
    send(['verify' => true, 'email' => $account['email']]);
}

// At most $max attempts per 15 minutes for each key
function limit_attempts(string $key, int $max = 10): void {
    run('DELETE FROM login_attempts WHERE attempted_at < ?', [time() - 900]);
    if (run('SELECT COUNT(*) FROM login_attempts WHERE attempt_key=?', [$key])->fetchColumn() >= $max) {
        fail('Too many attempts. Try again in a few minutes.', 429);
    }
    run('INSERT INTO login_attempts (attempt_key,attempted_at) VALUES (?,?)', [$key, time()]);
}

switch ($_GET['action'] ?? '') {
    case 'me':
        require_method('GET');
        send(['user' => current_user(), 'needsSetup' => !has_admin()]);

    case 'setup':       // creates the first administrator; closed once one exists
        require_method('POST');
        $b = input();
        if (has_admin()) fail('Setup is already complete.', 403);
        save_account(checked_account($b, 'admin'));

    case 'register':    // new accounts are always students
        require_method('POST');
        send_code(checked_account(input(), 'student'));

    case 'resend':
        require_method('POST');
        input();
        if (empty($_SESSION['pending'])) fail('Please fill in the sign-up form again.', 409);
        send_code(array_intersect_key($_SESSION['pending'], array_flip(['name', 'email', 'hash', 'role', 'faculty', 'year'])));

    case 'verify':
        require_method('POST');
        $code = field(input(), 'code');
        $p = $_SESSION['pending'] ?? null;
        if (!$p || $p['expires'] < time() || $p['tries'] >= 5) fail('The code expired. Request a new one.', 409);
        $_SESSION['pending']['tries']++;
        if (!preg_match('/^\d{6}$/', $code) || !password_verify($code, $p['code'])) fail('Wrong code.', 400);
        unset($_SESSION['pending']);
        if (email_taken($p['email'])) fail('This email is already registered.', 409);
        save_account($p);

    case 'login':
        require_method('POST');
        $b = input();
        $email = strtolower(field($b, 'email'));
        limit_attempts(substr(($_SERVER['REMOTE_ADDR'] ?? '') . ' ' . $email, 0, 180));
        $u = run('SELECT id,password_hash FROM users WHERE email=?', [$email])->fetch();
        if (!$u || !password_verify((string) ($b['pass'] ?? ''), $u['password_hash'])) fail('Invalid email or password.', 401);
        start_login((int) $u['id']);

    case 'logout':
        require_method('POST');
        $_SESSION = [];
        session_destroy();
        send(['ok' => true]);

    default:
        fail('Not found.', 404);
}

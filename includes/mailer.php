<?php
// Minimal SMTP client (no external libraries). Uses Gmail over TLS by default.
require_once __DIR__ . '/db.php';

function mail_settings(): array {
    $file = __DIR__ . '/mail.local.php';
    $local = is_file($file) ? require $file : [];
    return [
        'host' => getenv('UE_SMTP_HOST') ?: 'ssl://smtp.gmail.com',
        'port' => (int) (getenv('UE_SMTP_PORT') ?: 465),
        'user' => getenv('UE_SMTP_USER') ?: ($local['user'] ?? ''),
        // Google shows the app password in groups of four, so spaces are removed
        'pass' => str_replace(' ', '', getenv('UE_SMTP_PASS') ?: ($local['pass'] ?? '')),
    ];
}

// Send one command (or nothing) and check the reply code
function smtp_step($socket, ?string $command, int $expected): void {
    if ($command !== null) fwrite($socket, $command . "\r\n");
    do {
        $line = fgets($socket, 1000);
        if ($line === false) throw new RuntimeException('SMTP connection closed');
    } while (isset($line[3]) && $line[3] === '-');       // skip multi-line replies
    if ((int) substr($line, 0, 3) !== $expected) throw new RuntimeException('SMTP error: ' . trim($line));
}

// $to must already be validated (no line breaks); returns false if the message was not sent
function send_mail(string $to, string $subject, string $text): bool {
    $s = mail_settings();
    if ($s['user'] === '' || $s['pass'] === '') return false;
    try {
        $socket = @stream_socket_client("{$s['host']}:{$s['port']}", $errno, $error, 15);
        if (!$socket) throw new RuntimeException("Cannot connect: $error");
        stream_set_timeout($socket, 15);
        smtp_step($socket, null, 220);
        smtp_step($socket, 'EHLO localhost', 250);
        smtp_step($socket, 'AUTH LOGIN', 334);
        smtp_step($socket, base64_encode($s['user']), 334);
        smtp_step($socket, base64_encode($s['pass']), 235);
        smtp_step($socket, "MAIL FROM:<{$s['user']}>", 250);
        smtp_step($socket, "RCPT TO:<$to>", 250);
        smtp_step($socket, 'DATA', 354);
        $message = "From: UniEvents <{$s['user']}>\r\nTo: <$to>\r\nSubject: $subject\r\nDate: " . date(DATE_RFC2822) .
            "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" .
            chunk_split(base64_encode($text)) . '.';
        smtp_step($socket, $message, 250);
        fwrite($socket, "QUIT\r\n");
        fclose($socket);
        return true;
    } catch (RuntimeException $e) {
        error_log($e->getMessage());
        return false;
    }
}

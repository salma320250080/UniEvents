<?php
// Server-side validation with regular expressions (mirrors js/validation.js).
const RE_NAME     = "/^\p{L}[\p{L} .'\-]{2,59}$/u";
const RE_PASSWORD = '/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/';
const RE_DATE     = '/^\d{4}-\d{2}-\d{2}$/';
const RE_TIME     = '/^([01]\d|2[0-3]):[0-5]\d$/';
const RE_HALL     = '/^[\p{L}\p{N} .\-]{2,60}$/u';

// Read a field as a trimmed string (arrays and objects are treated as empty)
function field(array $data, string $key): string {
    $v = $data[$key] ?? '';
    return is_string($v) || is_int($v) ? trim((string) $v) : '';
}

function valid_email(string $email): bool {
    $domain = preg_quote(config()['email_domain'], '/');
    return strlen($email) <= 120 && preg_match("/^[a-z0-9._%+\-]+@$domain$/i", $email) === 1;
}

function valid_date(string $d): bool {
    if (!preg_match(RE_DATE, $d)) return false;
    [$y, $m, $day] = array_map('intval', explode('-', $d));
    return checkdate($m, $day, $y);
}

// Returns [field => message] for the account form
function validate_account(array $b, bool $isStudent): array {
    $errors = [];
    if (!preg_match(RE_NAME, field($b, 'name'))) $errors['name'] = 'Enter your full name (letters only, at least 3).';
    if (!valid_email(field($b, 'email'))) $errors['email'] = 'Use your university email (name@' . config()['email_domain'] . ').';
    if (!preg_match(RE_PASSWORD, (string) ($b['pass'] ?? ''))) $errors['pass'] = 'At least 8 characters, with a letter and a number.';
    if ($isStudent) {
        if (!in_array(field($b, 'faculty'), config()['faculties'], true)) $errors['faculty'] = 'Choose your faculty.';
        if (!preg_match('/^[1-5]$/', field($b, 'year'))) $errors['year'] = 'Choose your year.';
    }
    return $errors;
}

// Returns [field => message] for the event form
function validate_event(array $b, bool $isNew): array {
    $e = [];
    $len = fn(string $k) => mb_strlen(field($b, $k));
    if ($len('title') < 3 || $len('title') > 100) $e['title'] = 'Title must be 3 to 100 characters.';
    if ($len('desc') < 10 || $len('desc') > 1000) $e['desc'] = 'Description must be 10 to 1000 characters.';
    if (!in_array(field($b, 'cat'), config()['categories'], true)) $e['cat'] = 'Choose a category.';
    if (!in_array(field($b, 'faculty'), config()['faculties'], true)) $e['faculty'] = 'Choose a faculty.';
    if (!valid_date(field($b, 'date'))) $e['date'] = 'Enter the date as YYYY-MM-DD.';
    elseif ($isNew && field($b, 'date') < date('Y-m-d')) $e['date'] = 'The date cannot be in the past.';
    if (!preg_match(RE_TIME, field($b, 'start'))) $e['start'] = 'Enter the time as HH:MM.';
    if (!preg_match(RE_TIME, field($b, 'end'))) $e['end'] = 'Enter the time as HH:MM.';
    elseif (field($b, 'end') <= field($b, 'start')) $e['end'] = 'End time must be after start time.';
    if (!preg_match(RE_HALL, field($b, 'hall'))) $e['hall'] = 'Hall: 2 to 60 letters or numbers.';
    $cap = field($b, 'capacity');
    if (!preg_match('/^\d{1,4}$/', $cap) || $cap < 1 || $cap > 5000) $e['capacity'] = 'Capacity must be between 1 and 5000.';
    if (!valid_date(field($b, 'deadline'))) $e['deadline'] = 'Enter the date as YYYY-MM-DD.';
    elseif (field($b, 'deadline') > field($b, 'date')) $e['deadline'] = 'Deadline must be on or before the event date.';
    return $e;
}

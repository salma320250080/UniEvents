<?php
// Organizer tools: list | csv | attendance | checkin
require __DIR__ . '/../includes/events.php';

$u = require_login('organizer', 'admin');
$action = $_GET['action'] ?? '';
$id = (int) ($_GET['id'] ?? 0);

function registrants(int $eventId): array {
    $rows = run('SELECT r.id,r.status,r.attended,u.name,u.email FROM registrations r JOIN users u ON u.id=r.user_id
                 WHERE r.event_id=? ORDER BY r.id', [$eventId])->fetchAll();
    return array_map(fn($r) => ['id' => (int) $r['id'], 'attended' => (bool) $r['attended']] + $r, $rows);
}

if ($action === 'list' || $action === 'csv') {
    require_method('GET');
    owned_event($id, $u);
    if ($action === 'list') send(registrants($id));
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="registrants.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");     // lets Excel read Arabic names correctly
    // a leading quote stops spreadsheets from running a cell as a formula
    $safe = fn(string $s) => preg_match('/^[=+\-@]/', $s) ? "'$s" : $s;
    fputcsv($out, ['name', 'email', 'status', 'attended'], ',', '"', '');
    foreach (registrants($id) as $r) {
        fputcsv($out, [$safe($r['name']), $safe($r['email']), $r['status'], $r['attended'] ? 'yes' : 'no'], ',', '"', '');
    }
    exit;
}

require_method('POST');
$b = input();

if ($action === 'attendance') {       // id = registration id
    $eventId = run('SELECT event_id FROM registrations WHERE id=?', [$id])->fetchColumn();
    if (!$eventId) fail('Not found.', 404);
    owned_event((int) $eventId, $u);
    run('UPDATE registrations SET attended=? WHERE id=?', [empty($b['attended']) ? 0 : 1, $id]);
    send(['ok' => true]);
}
if ($action === 'checkin') {          // id = event id
    owned_event($id, $u);
    $code = field($b, 'code');
    if (!preg_match('/^UE-\d+-[a-f0-9]{12}$/', $code)) fail('This is not a UniEvents ticket code.');
    $r = run("SELECT r.id,r.attended,u.name FROM registrations r JOIN users u ON u.id=r.user_id
              WHERE r.event_id=? AND r.ticket=? AND r.status='confirmed'", [$id, $code])->fetch();
    if (!$r) fail('Invalid ticket for this event.', 404);
    if ($r['attended']) fail("{$r['name']} was already checked in.", 409);
    run('UPDATE registrations SET attended=1 WHERE id=?', [$r['id']]);
    send(['ok' => true, 'name' => $r['name']]);
}
fail('Not found.', 404);

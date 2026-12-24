<?php
// Event logic shared by the JSON API and the XML feed.
require_once __DIR__ . '/helpers.php';

// Events the user may see, shaped for the browser (never exposes other students' emails)
function visible_events(?array $u): array {
    $where = "e.status='approved'";
    $params = [];
    if ($u && $u['role'] === 'admin') $where = '1=1';
    elseif ($u && $u['role'] === 'organizer') { $where .= ' OR e.owner_id=?'; $params[] = $u['id']; }

    $rows = run("SELECT e.*, o.name AS org,
        (SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id AND r.status='confirmed') AS taken,
        (SELECT COUNT(*) FROM registrations r WHERE r.event_id=e.id AND r.status='waitlist') AS waitlisted
        FROM events e JOIN users o ON o.id=e.owner_id WHERE $where ORDER BY e.date, e.start_time", $params)->fetchAll();

    $mine = [];
    if ($u) {
        foreach (run("SELECT r.*, (SELECT COUNT(*) FROM registrations w WHERE w.event_id=r.event_id AND w.status='waitlist' AND w.id<=r.id) AS position
                      FROM registrations r WHERE r.user_id=?", [$u['id']]) as $r) {
            $mine[$r['event_id']] = ['status' => $r['status'], 'ticket' => $r['ticket'], 'attended' => (bool) $r['attended'],
                'position' => $r['status'] === 'waitlist' ? (int) $r['position'] : 0];
        }
    }

    return array_map(fn($e) => [
        'id' => (int) $e['id'], 'title' => $e['title'], 'desc' => $e['description'], 'cat' => $e['category'], 'faculty' => $e['faculty'],
        'date' => $e['date'], 'start' => substr($e['start_time'], 0, 5), 'end' => substr($e['end_time'], 0, 5), 'hall' => $e['hall'],
        'org' => $e['org'], 'owner' => (int) $e['owner_id'], 'capacity' => (int) $e['capacity'], 'deadline' => $e['deadline'],
        'status' => $e['status'], 'taken' => (int) $e['taken'], 'waitlisted' => (int) $e['waitlisted'], 'mine' => $mine[$e['id']] ?? null,
    ], $rows);
}

// Lock the event row so two students can never take the last seat together
function lock_event(int $id): ?array {
    return run('SELECT * FROM events WHERE id=? FOR UPDATE', [$id])->fetch() ?: null;
}

// Move waitlisted students into free seats, oldest first (call inside a transaction)
function promote(int $eventId): void {
    $e = lock_event($eventId);
    if (!$e) return;
    $taken = (int) run("SELECT COUNT(*) FROM registrations WHERE event_id=? AND status='confirmed' FOR UPDATE", [$eventId])->fetchColumn();
    $free = max(0, (int) $e['capacity'] - $taken);
    if ($free > 0) run("UPDATE registrations SET status='confirmed' WHERE event_id=? AND status='waitlist' ORDER BY id LIMIT $free", [$eventId]);
}

// Another event using the same hall at an overlapping time
function hall_clash(array $b, int $ignoreId = 0): ?array {
    return run("SELECT * FROM events WHERE id<>? AND status<>'rejected' AND hall=? AND date=? AND start_time<? AND end_time>?",
        [$ignoreId, field($b, 'hall'), field($b, 'date'), field($b, 'end'), field($b, 'start')])->fetch() ?: null;
}

// The event, only if the user owns it (or is an administrator)
function owned_event(int $id, array $u): array {
    $e = run('SELECT * FROM events WHERE id=?', [$id])->fetch();
    if (!$e) fail('Event not found.', 404);
    if ($u['role'] !== 'admin' && (int) $e['owner_id'] !== (int) $u['id']) fail('This is not your event.', 403);
    return $e;
}

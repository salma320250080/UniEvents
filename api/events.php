<?php
// Events: list | summary | create | update | delete | status | register | cancel
require __DIR__ . '/../includes/events.php';

$action = $_GET['action'] ?? '';
$id = (int) ($_GET['id'] ?? 0);

if ($action === 'list') {
    require_method('GET');
    send(visible_events(current_user()));
}
if ($action === 'summary') {
    require_method('GET');
    send([
        'events' => (int) run("SELECT COUNT(*) FROM events WHERE status='approved'")->fetchColumn(),
        'students' => (int) run("SELECT COUNT(*) FROM users WHERE role='student'")->fetchColumn(),
        'clubs' => (int) run("SELECT COUNT(*) FROM users WHERE role='organizer'")->fetchColumn(),
    ]);
}

require_method('POST');
$b = input();

switch ($action) {
    case 'create':
    case 'update':
        $u = require_login('organizer', 'admin');
        $isNew = $action === 'create';
        if (!$isNew) owned_event($id, $u);
        $errors = validate_event($b, $isNew);
        if ($errors) fail(reset($errors), 400, ['errors' => $errors]);
        if ($c = hall_clash($b, $isNew ? 0 : $id)) {
            fail("Hall clash: \"{$c['title']}\" already uses {$c['hall']} from " . substr($c['start_time'], 0, 5) . ' to ' . substr($c['end_time'], 0, 5) . '.', 409);
        }
        $values = array_map(fn($k) => field($b, $k), ['title', 'desc', 'cat', 'faculty', 'date', 'start', 'end', 'hall', 'capacity', 'deadline']);
        if ($isNew) {
            run('INSERT INTO events (title,description,category,faculty,date,start_time,end_time,hall,capacity,deadline,status,owner_id)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', array_merge($values, [$u['role'] === 'admin' ? 'approved' : 'pending', $u['id']]));
            send(['id' => (int) db()->lastInsertId()], 201);
        }
        transaction(function () use ($values, $id) {
            run('UPDATE events SET title=?,description=?,category=?,faculty=?,date=?,start_time=?,end_time=?,hall=?,capacity=?,deadline=? WHERE id=?',
                array_merge($values, [$id]));
            promote($id);
        });
        send(['ok' => true]);

    case 'delete':
        $u = require_login('organizer', 'admin');
        owned_event($id, $u);
        run('DELETE FROM events WHERE id=?', [$id]);
        send(['ok' => true]);

    case 'status':
        require_login('admin');
        $status = field($b, 'status');
        if (!in_array($status, ['approved', 'rejected', 'pending'], true)) fail('Invalid status.');
        if (!run('SELECT 1 FROM events WHERE id=?', [$id])->fetchColumn()) fail('Event not found.', 404);
        run('UPDATE events SET status=? WHERE id=?', [$status, $id]);
        send(['ok' => true]);

    case 'register':
        $u = require_login();
        $status = transaction(function () use ($id, $u, $b) {
            $e = lock_event($id);
            if (!$e || $e['status'] !== 'approved') fail('Event not found.', 404);
            if ($e['deadline'] < date('Y-m-d')) fail('Registration deadline has passed.', 409);
            if (run('SELECT 1 FROM registrations WHERE event_id=? AND user_id=?', [$id, $u['id']])->fetchColumn()) fail('Already registered.', 409);
            if (empty($b['force'])) {      // time-clash warning: the browser may confirm and resend with force
                $clash = run('SELECT ev.title FROM registrations r JOIN events ev ON ev.id=r.event_id
                              WHERE r.user_id=? AND ev.date=? AND ev.start_time<? AND ev.end_time>?',
                    [$u['id'], $e['date'], $e['end_time'], $e['start_time']])->fetchColumn();
                if ($clash !== false) fail("This overlaps with \"$clash\".", 409, ['clash' => $clash]);
            }
            $taken = run("SELECT COUNT(*) FROM registrations WHERE event_id=? AND status='confirmed' FOR UPDATE", [$id])->fetchColumn();
            $status = $taken < $e['capacity'] ? 'confirmed' : 'waitlist';
            run('INSERT INTO registrations (event_id,user_id,status,ticket) VALUES (?,?,?,?)',
                [$id, $u['id'], $status, "UE-$id-" . bin2hex(random_bytes(6))]);
            return $status;
        });
        send(['status' => $status], 201);

    case 'cancel':
        $u = require_login();
        transaction(function () use ($id, $u) {
            lock_event($id);
            if (!run('DELETE FROM registrations WHERE event_id=? AND user_id=?', [$id, $u['id']])->rowCount()) fail('You are not registered.', 404);
            promote($id);
        });
        send(['ok' => true]);

    default:
        fail('Not found.', 404);
}

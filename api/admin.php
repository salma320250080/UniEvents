<?php
// Administrator: users | role | stats
require __DIR__ . '/../includes/helpers.php';

$me = require_login('admin');
switch ($_GET['action'] ?? '') {
    case 'users':
        require_method('GET');
        $rows = run('SELECT id,name,email,role,faculty,year FROM users ORDER BY id')->fetchAll();
        send(array_map(fn($r) => ['id' => (int) $r['id']] + $r, $rows));

    case 'role':
        require_method('POST');
        $id = (int) ($_GET['id'] ?? 0);
        $role = field(input(), 'role');
        if (!in_array($role, ['student', 'organizer', 'admin'], true)) fail('Invalid role.');
        if ($id === (int) $me['id']) fail('You cannot change your own role.', 409);
        if (!run('SELECT 1 FROM users WHERE id=?', [$id])->fetchColumn()) fail('User not found.', 404);
        run('UPDATE users SET role=? WHERE id=?', [$role, $id]);
        send(['ok' => true]);

    case 'stats':
        require_method('GET');
        $rows = run('SELECT e.category AS cat, COUNT(r.id) AS n FROM events e
                     LEFT JOIN registrations r ON r.event_id=e.id GROUP BY e.category')->fetchAll();
        send(array_map(fn($r) => ['cat' => $r['cat'], 'n' => (int) $r['n']], $rows));

    default:
        fail('Not found.', 404);
}

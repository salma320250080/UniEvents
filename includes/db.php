<?php
// Database layer (PDO + MySQL). Creates the database and tables on first use.
function config(): array {
    static $c = null;
    return $c ?? ($c = require __DIR__ . '/config.php');
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = config();
    $opts = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    $dsn = "mysql:host={$c['db_host']};charset=utf8mb4";
    try {
        $pdo = new PDO("$dsn;dbname={$c['db_name']}", $c['db_user'], $c['db_pass'], $opts);
        $pdo->query('SELECT 1 FROM login_attempts LIMIT 1');
    } catch (PDOException $e) {
        // 1049 = unknown database, 42S02 = missing table: first run
        if ($e->getCode() !== 1049 && $e->getCode() !== '42S02') throw $e;
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], $opts);
        $name = str_replace('`', '', $c['db_name']);
        $pdo->exec("CREATE DATABASE IF NOT EXISTS `$name` CHARACTER SET utf8mb4");
        $pdo->exec("USE `$name`");
        $sql = preg_replace('/^--.*$/m', '', file_get_contents(__DIR__ . '/../database/schema.sql'));
        foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) $pdo->exec($statement);
    }
    return $pdo;
}

// Run a prepared statement (protects against SQL injection)
function run(string $sql, array $params = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

// Run a function inside one all-or-nothing transaction
function transaction(callable $fn) {
    db()->beginTransaction();
    try {
        $result = $fn();
        db()->commit();
        return $result;
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}

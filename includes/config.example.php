<?php
// Application settings. The defaults match a fresh XAMPP installation.
return [
    'db_host' => getenv('UE_DB_HOST') ?: '127.0.0.1',
    'db_name' => getenv('UE_DB_NAME') ?: 'unievents',
    'db_user' => getenv('UE_DB_USER') ?: 'root',
    'db_pass' => getenv('UE_DB_PASS') ?: '',
    'email_domain' => 'ejust.edu.eg',
    'timezone' => 'Africa/Cairo',
    'categories' => ['Workshop', 'Sports', 'Culture', 'Career'],
    'faculties' => ['Engineering', 'Computer Science', 'Business', 'Science', 'Arts'],
];

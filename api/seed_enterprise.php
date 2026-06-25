<?php
require_once 'cors.php';
require_once 'db.php';

$results = [];

$users = [
    [
        'first_name' => 'Recruiter',
        'last_name'  => 'User',
        'email'      => 'recruiter@test.com',
        'password'   => md5('recruiter123'),
        'role'       => 2,
    ],
    [
        'first_name' => 'Officer',
        'last_name'  => 'User',
        'email'      => 'officer@test.com',
        'password'   => md5('officer123'),
        'role'       => 3,
    ],
    [
        'first_name' => 'Student',
        'last_name'  => 'User',
        'email'      => 'student@test.com',
        'password'   => md5('student123'),
        'role'       => 4,
    ],
];

foreach ($users as $u) {
    $stmt = $pdo->prepare("SELECT id FROM tbl_users WHERE email = ?");
    $stmt->execute([$u['email']]);
    if ($stmt->fetch()) {
        $results[] = 'Already exists (skipped): ' . $u['email'];
    } else {
        $ins = $pdo->prepare(
            "INSERT INTO tbl_users (first_name, last_name, email, password, user_role_id)
             VALUES (?, ?, ?, ?, ?)"
        );
        $ins->execute([$u['first_name'], $u['last_name'], $u['email'], $u['password'], $u['role']]);
        $results[] = 'Created: ' . $u['email'] . ' (role ' . $u['role'] . ')';
    }
}

echo json_encode(['done' => true, 'results' => $results], JSON_PRETTY_PRINT);

<?php
require_once 'cors.php';
require_once 'db.php';
session_start();

$body = json_decode(file_get_contents('php://input'), true);
$email    = $body['email']    ?? '';
$password = $body['password'] ?? '';

$stmt = $pdo->prepare("SELECT * FROM tbl_users WHERE email = ? AND password = ?");
$stmt->execute([$email, md5($password)]);
$user = $stmt->fetch();

if (!$user) {
    http_response_code(401);
    echo json_encode(['error' => 'Invalid email or password']);
    exit;
}

$_SESSION['user_id']      = $user['id'];
$_SESSION['user_role_id'] = $user['user_role_id'];

// For student accounts, resolve (or auto-create) the students table row and use that id
// so profile/application lookups always reference students.id, not tbl_users.id
$resolvedId = (string)$user['id'];
if ((int)$user['user_role_id'] === 4) {
    $sStmt = $pdo->prepare("SELECT id FROM students WHERE email = ?");
    $sStmt->execute([$user['email']]);
    $sRow = $sStmt->fetch();
    if ($sRow) {
        $resolvedId = (string)$sRow['id'];
    } else {
        // Auto-create students row for this user
        $fullName = trim($user['first_name'] . ' ' . $user['last_name']);
        try {
            $pdo->prepare("INSERT INTO students (id, name, email, status) VALUES (?, ?, ?, 'active')")
                ->execute([$user['id'], $fullName, $user['email']]);
            $resolvedId = (string)$user['id'];
        } catch (PDOException $e) {
            $pdo->prepare("INSERT INTO students (name, email, status) VALUES (?, ?, 'active')")
                ->execute([$fullName, $user['email']]);
            $newStmt = $pdo->prepare("SELECT id FROM students WHERE email = ?");
            $newStmt->execute([$user['email']]);
            $newRow = $newStmt->fetch();
            if ($newRow) $resolvedId = (string)$newRow['id'];
        }
    }
}

echo json_encode([
    'id'     => $resolvedId,
    'name'   => trim($user['first_name'] . ' ' . $user['last_name']),
    'email'  => $user['email'],
    'role'   => match((int)$user['user_role_id']) {
        1       => 'admin',
        2       => 'recruiter',
        3       => 'placement_officer',
        4       => 'student',
        default => 'student',
    },
    'avatar' => null,
]);

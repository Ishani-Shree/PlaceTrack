<?php
require_once 'cors.php';
require_once 'db.php';
session_start();

$body = json_decode(file_get_contents('php://input'), true);
$firstName = trim($body['firstName'] ?? '');
$lastName  = trim($body['lastName']  ?? '');
$email     = trim($body['email']     ?? '');
$password  = $body['password']       ?? '';

if (!$firstName || !$email || !$password) {
    http_response_code(400);
    echo json_encode(['error' => 'First name, email and password are required']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid email address']);
    exit;
}

if (strlen($password) < 6) {
    http_response_code(400);
    echo json_encode(['error' => 'Password must be at least 6 characters']);
    exit;
}

// Check duplicate email
$stmt = $pdo->prepare("SELECT id FROM tbl_users WHERE email = ?");
$stmt->execute([$email]);
if ($stmt->fetch()) {
    http_response_code(409);
    echo json_encode(['error' => 'An account with this email already exists']);
    exit;
}

// Insert new student user (role 4 = student)
$stmt = $pdo->prepare(
    "INSERT INTO tbl_users (first_name, last_name, email, password, user_role_id)
     VALUES (?, ?, ?, ?, 4)"
);
$stmt->execute([$firstName, $lastName, $email, md5($password)]);
$newUserId = (int)$pdo->lastInsertId();

$_SESSION['user_id']      = $newUserId;
$_SESSION['user_role_id'] = 4;

// Create a matching row in students table and resolve the students.id
// (login.php does the same thing so both paths return the same id)
$fullName  = trim("$firstName $lastName");
$resolvedId = (string)$newUserId;
try {
    $pdo->prepare("INSERT INTO students (id, name, email, status) VALUES (?, ?, ?, 'active')")
        ->execute([$newUserId, $fullName, $email]);
} catch (PDOException $e) {
    // id conflict with existing student — insert without explicit id
    try {
        $pdo->prepare("INSERT INTO students (name, email, status) VALUES (?, ?, 'active')")
            ->execute([$fullName, $email]);
    } catch (PDOException $e2) { /* already exists by email */ }
    $idStmt = $pdo->prepare("SELECT id FROM students WHERE email = ?");
    $idStmt->execute([$email]);
    $idRow = $idStmt->fetch();
    if ($idRow) $resolvedId = (string)$idRow['id'];
}

echo json_encode([
    'id'     => $resolvedId,
    'name'   => $fullName,
    'email'  => $email,
    'role'   => 'student',
    'avatar' => null,
]);

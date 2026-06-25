<?php
require_once 'cors.php';
require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

function formatStudent(array $row): array {
    $skills = json_decode($row['skills'] ?? '[]', true);
    if (!is_array($skills)) $skills = [];
    return [
        'id'             => (string)$row['id'],
        'name'           => $row['name']  ?? '',
        'email'          => $row['email'] ?? '',
        'phone'          => $row['phone'] ?? '',
        'degree'         => $row['degree'] ?? 'Bachelor of Science',
        'major'          => $row['major']  ?? 'Computer Science',
        'graduationYear' => (int)($row['graduation_year'] ?? 2024),
        'gpa'            => (float)($row['gpa'] ?? 3.0),
        'skills'         => $skills,
        'resumeUrl'      => $row['cv'] ? 'http://localhost:8000/uploads/' . $row['cv'] : null,
        'avatar'         => null,
        'status'         => $row['status'] ?? 'active',
    ];
}

switch ($method) {
    case 'GET':
        try {
        if ($id) {
            $stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) {
                // No students row — check if a tbl_users student account exists with this id
                $us = $pdo->prepare("SELECT * FROM tbl_users WHERE id = ? AND user_role_id = 4");
                $us->execute([$id]);
                $tblUser = $us->fetch();
                if ($tblUser) {
                    $fullName = trim($tblUser['first_name'] . ' ' . $tblUser['last_name']);
                    // Also try lookup by email in case a students row already exists
                    $byEmail = $pdo->prepare("SELECT * FROM students WHERE email = ?");
                    $byEmail->execute([$tblUser['email']]);
                    $row = $byEmail->fetch();
                    if (!$row) {
                        // Auto-create a students row with the same id so lookups stay consistent
                        try {
                            $pdo->prepare(
                                "INSERT INTO students (id, name, email, status) VALUES (?, ?, ?, 'active')"
                            )->execute([$id, $fullName, $tblUser['email']]);
                        } catch (PDOException $e) {
                            // Duplicate id — fall back: insert without explicit id
                            $pdo->prepare(
                                "INSERT INTO students (name, email, status) VALUES (?, ?, 'active')"
                            )->execute([$fullName, $tblUser['email']]);
                        }
                        $stmt2 = $pdo->prepare("SELECT * FROM students WHERE id = ?");
                        $stmt2->execute([$id]);
                        $row = $stmt2->fetch();
                        if (!$row) {
                            // Fallback: look up by email again after insert-without-id
                            $byEmail->execute([$tblUser['email']]);
                            $row = $byEmail->fetch();
                        }
                    }
                }
            }
            if (!$row) { http_response_code(404); echo json_encode(['error' => 'Not found']); exit; }
            echo json_encode(formatStudent($row));
        } else {
            $rows = $pdo->query("SELECT * FROM students ORDER BY id DESC")->fetchAll();
            echo json_encode(array_map('formatStudent', $rows));
        }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
        }
        break;

    case 'POST':
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("INSERT INTO students (name, email, phone, bio, degree, major, graduation_year, gpa, skills, status) VALUES (?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $b['name'] ?? '', $b['email'] ?? '', $b['phone'] ?? '', $b['bio'] ?? '',
            $b['degree'] ?? 'Bachelor of Science', $b['major'] ?? '',
            $b['graduationYear'] ?? 2024, $b['gpa'] ?? 3.0,
            json_encode($b['skills'] ?? []), $b['status'] ?? 'active',
        ]);
        $stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
        $stmt->execute([$pdo->lastInsertId()]);
        echo json_encode(formatStudent($stmt->fetch()));
        break;

    case 'PUT':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare(
            "UPDATE students SET name=?, email=?, phone=?, bio=?, degree=?, major=?,
             graduation_year=?, gpa=?, skills=?, status=? WHERE id=?"
        );
        $stmt->execute([
            $b['name'] ?? '', $b['email'] ?? '', $b['phone'] ?? '', $b['bio'] ?? '',
            $b['degree'] ?? '', $b['major'] ?? '',
            $b['graduationYear'] ?? 2024, $b['gpa'] ?? 3.0,
            json_encode(array_filter(array_map('trim', explode(',', $b['skills'] ?? '')))),
            $b['status'] ?? 'active',
            $id,
        ]);
        $stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(formatStudent($stmt->fetch()));
        break;

    case 'DELETE':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $pdo->prepare("DELETE FROM students WHERE id = ?")->execute([$id]);
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}

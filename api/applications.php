<?php
require_once 'cors.php';
require_once 'db.php';

// Ensure tbl_applications exists and tbl_job_post has company_id
$setupSqls = [
    "CREATE TABLE IF NOT EXISTS tbl_applications (
        id INT NOT NULL AUTO_INCREMENT,
        student_id INT NOT NULL,
        job_id INT NOT NULL,
        applied_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'pending',
        notes TEXT DEFAULT NULL,
        PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=latin1",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS company_id INT DEFAULT NULL",
];
foreach ($setupSqls as $sql) {
    try { $pdo->exec($sql); } catch (PDOException $e) { /* already exists */ }
}

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;
$studentId = $_GET['student_id'] ?? null;

function formatApplication(array $row): array {
    return [
        'id'          => (string)$row['id'],
        'studentId'   => (string)$row['student_id'],
        'studentName' => $row['student_name'] ?? '',
        'eventId'     => (string)$row['job_id'],
        'eventTitle'  => $row['job_role'] ?? '',
        'companyName' => $row['cp_name'] ?? '',
        'appliedDate' => $row['applied_date'] ?? '',
        'status'      => $row['status'] ?? 'pending',
        'notes'       => $row['notes'] ?? '',
    ];
}

$joinSql = "SELECT a.*, s.name as student_name, j.job_title as job_role, c.cp_name
            FROM tbl_applications a
            LEFT JOIN students s ON a.student_id = s.id
            LEFT JOIN tbl_job_post j ON a.job_id = j.id
            LEFT JOIN tbl_company c ON j.company_id = c.id";

switch ($method) {
    case 'GET':
        try {
            if ($id) {
                $stmt = $pdo->prepare("$joinSql WHERE a.id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) { http_response_code(404); echo json_encode(['error' => 'Not found']); exit; }
                echo json_encode(formatApplication($row));
            } elseif ($studentId) {
                $stmt = $pdo->prepare("$joinSql WHERE a.student_id = ? ORDER BY a.id DESC");
                $stmt->execute([$studentId]);
                echo json_encode(array_map('formatApplication', $stmt->fetchAll()));
            } else {
                $rows = $pdo->query("$joinSql ORDER BY a.id DESC")->fetchAll();
                echo json_encode(array_map('formatApplication', $rows));
            }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
        }
        break;

    case 'POST':
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare(
            "INSERT INTO tbl_applications (student_id, job_id, status, notes) VALUES (?,?,?,?)"
        );
        $stmt->execute([
            $b['studentId'] ?? 0,
            $b['eventId']   ?? 0,
            $b['status']    ?? 'pending',
            $b['notes']     ?? '',
        ]);
        $newId = $pdo->lastInsertId();
        $stmt = $pdo->prepare("$joinSql WHERE a.id = ?");
        $stmt->execute([$newId]);
        echo json_encode(formatApplication($stmt->fetch()));
        break;

    case 'PUT':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("UPDATE tbl_applications SET status = ?, notes = ? WHERE id = ?");
        $stmt->execute([$b['status'] ?? 'pending', $b['notes'] ?? '', $id]);
        $stmt = $pdo->prepare("$joinSql WHERE a.id = ?");
        $stmt->execute([$id]);
        echo json_encode(formatApplication($stmt->fetch()));
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}

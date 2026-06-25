<?php
require_once 'cors.php';
require_once 'db.php';

$method    = $_SERVER['REQUEST_METHOD'];
$id        = $_GET['id'] ?? null;
$studentId = $_GET['student_id'] ?? null;

function formatOffer(array $row): array {
    return [
        'id'          => (string)$row['id'],
        'studentId'   => (string)$row['student_id'],
        'studentName' => $row['student_name'] ?? '',
        'companyId'   => (string)$row['company_id'],
        'companyName' => $row['cp_name'] ?? '',
        'package'     => $row['package'] ?? '',
        'offerDate'   => $row['offer_date'] ?? '',
        'joiningDate' => $row['joining_date'] ?? '',
        'status'      => $row['status'] ?? 'pending',
        'notes'       => $row['notes'] ?? '',
    ];
}

$joinSql = "SELECT o.*, s.name as student_name, c.cp_name
            FROM tbl_offers o
            LEFT JOIN students s ON o.student_id = s.id
            LEFT JOIN tbl_company c ON o.company_id = c.id";

try {
    switch ($method) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("$joinSql WHERE o.id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) {
                    http_response_code(404);
                    echo json_encode(['error' => 'Not found']);
                    exit;
                }
                echo json_encode(formatOffer($row));
            } elseif ($studentId) {
                $stmt = $pdo->prepare("$joinSql WHERE o.student_id = ? ORDER BY o.id DESC");
                $stmt->execute([$studentId]);
                echo json_encode(array_map('formatOffer', $stmt->fetchAll()));
            } else {
                $rows = $pdo->query("$joinSql ORDER BY o.id DESC")->fetchAll();
                echo json_encode(array_map('formatOffer', $rows));
            }
            break;

        case 'POST':
            $b = json_decode(file_get_contents('php://input'), true);
            $stmt = $pdo->prepare(
                "INSERT INTO tbl_offers
                    (application_id, student_id, company_id, job_id, package,
                     offer_date, joining_date, status, notes)
                 VALUES (?,?,?,?,?,?,?,?,?)"
            );
            $stmt->execute([
                $b['application_id'] ?? null,
                $b['student_id']     ?? 0,
                $b['company_id']     ?? 0,
                $b['job_id']         ?? null,
                $b['package']        ?? '',
                $b['offer_date']     ?? null,
                $b['joining_date']   ?? null,
                $b['status']         ?? 'pending',
                $b['notes']          ?? '',
            ]);
            $newId = $pdo->lastInsertId();
            $stmt = $pdo->prepare("$joinSql WHERE o.id = ?");
            $stmt->execute([$newId]);
            http_response_code(201);
            echo json_encode(formatOffer($stmt->fetch()));
            break;

        case 'PUT':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'ID required']);
                exit;
            }
            $b = json_decode(file_get_contents('php://input'), true);
            $stmt = $pdo->prepare(
                "UPDATE tbl_offers SET
                    application_id = ?, student_id = ?, company_id = ?, job_id = ?,
                    package = ?, offer_date = ?, joining_date = ?, status = ?, notes = ?
                 WHERE id = ?"
            );
            $stmt->execute([
                $b['application_id'] ?? null,
                $b['student_id']     ?? 0,
                $b['company_id']     ?? 0,
                $b['job_id']         ?? null,
                $b['package']        ?? '',
                $b['offer_date']     ?? null,
                $b['joining_date']   ?? null,
                $b['status']         ?? 'pending',
                $b['notes']          ?? '',
                $id,
            ]);
            $stmt = $pdo->prepare("$joinSql WHERE o.id = ?");
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) {
                http_response_code(404);
                echo json_encode(['error' => 'Not found']);
                exit;
            }
            echo json_encode(formatOffer($row));
            break;

        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    $msg = $e->getMessage();
    if (strpos($msg, "tbl_offers") !== false && strpos($msg, "doesn't exist") !== false) {
        http_response_code(503);
        echo json_encode(['error' => 'Table tbl_offers does not exist', 'detail' => $msg]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Database error', 'detail' => $msg]);
    }
}

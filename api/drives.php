<?php
require_once 'cors.php';
require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = $_GET['id'] ?? null;

function formatDrive(array $row): array {
    return [
        'id'                   => (string)$row['id'],
        'title'                => $row['title'] ?? '',
        'companyId'            => (string)$row['company_id'],
        'companyName'          => $row['cp_name'] ?? '',
        'venue'                => $row['venue'] ?? '',
        'date'                 => $row['event_date'] ?? '',
        'deadline'             => $row['registration_deadline'] ?? '',
        'eligibility'          => [
            'cgpa'        => isset($row['eligibility_cgpa']) ? (float)$row['eligibility_cgpa'] : null,
            'maxBacklogs' => isset($row['eligibility_backlogs']) ? (int)$row['eligibility_backlogs'] : 0,
            'branches'    => $row['eligibility_branch'] ?? '',
        ],
        'coordinator'          => [
            'name'  => $row['coordinator_name'] ?? '',
            'email' => $row['coordinator_email'] ?? '',
        ],
        'status'               => $row['status'] ?? 'upcoming',
        'description'          => $row['description'] ?? '',
    ];
}

$joinSql = "SELECT d.*, c.cp_name
            FROM tbl_drives d
            LEFT JOIN tbl_company c ON d.company_id = c.id";

try {
    switch ($method) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("$joinSql WHERE d.id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) {
                    http_response_code(404);
                    echo json_encode(['error' => 'Not found']);
                    exit;
                }
                echo json_encode(formatDrive($row));
            } else {
                $rows = $pdo->query("$joinSql ORDER BY d.event_date DESC")->fetchAll();
                echo json_encode(array_map('formatDrive', $rows));
            }
            break;

        case 'POST':
            $b = json_decode(file_get_contents('php://input'), true);
            $stmt = $pdo->prepare(
                "INSERT INTO tbl_drives
                    (title, company_id, venue, event_date, registration_deadline,
                     eligibility_cgpa, eligibility_backlogs, eligibility_branch,
                     coordinator_name, coordinator_email, status, description)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
            );
            $stmt->execute([
                $b['title']                  ?? '',
                $b['company_id']             ?? 0,
                $b['venue']                  ?? '',
                $b['event_date']             ?? null,
                $b['registration_deadline']  ?? null,
                $b['eligibility_cgpa']       ?? null,
                $b['eligibility_backlogs']   ?? 0,
                $b['eligibility_branch']     ?? '',
                $b['coordinator_name']       ?? '',
                $b['coordinator_email']      ?? '',
                $b['status']                 ?? 'upcoming',
                $b['description']            ?? '',
            ]);
            $newId = $pdo->lastInsertId();
            $stmt = $pdo->prepare("$joinSql WHERE d.id = ?");
            $stmt->execute([$newId]);
            http_response_code(201);
            echo json_encode(formatDrive($stmt->fetch()));
            break;

        case 'PUT':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'ID required']);
                exit;
            }
            $b = json_decode(file_get_contents('php://input'), true);
            $stmt = $pdo->prepare(
                "UPDATE tbl_drives SET
                    title = ?, company_id = ?, venue = ?, event_date = ?,
                    registration_deadline = ?, eligibility_cgpa = ?,
                    eligibility_backlogs = ?, eligibility_branch = ?,
                    coordinator_name = ?, coordinator_email = ?,
                    status = ?, description = ?
                 WHERE id = ?"
            );
            $stmt->execute([
                $b['title']                  ?? '',
                $b['company_id']             ?? 0,
                $b['venue']                  ?? '',
                $b['event_date']             ?? null,
                $b['registration_deadline']  ?? null,
                $b['eligibility_cgpa']       ?? null,
                $b['eligibility_backlogs']   ?? 0,
                $b['eligibility_branch']     ?? '',
                $b['coordinator_name']       ?? '',
                $b['coordinator_email']      ?? '',
                $b['status']                 ?? 'upcoming',
                $b['description']            ?? '',
                $id,
            ]);
            $stmt = $pdo->prepare("$joinSql WHERE d.id = ?");
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) {
                http_response_code(404);
                echo json_encode(['error' => 'Not found']);
                exit;
            }
            echo json_encode(formatDrive($row));
            break;

        case 'DELETE':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'ID required']);
                exit;
            }
            $stmt = $pdo->prepare("DELETE FROM tbl_drives WHERE id = ?");
            $stmt->execute([$id]);
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Not found']);
                exit;
            }
            echo json_encode(['success' => true]);
            break;

        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
    }
} catch (PDOException $e) {
    $msg = $e->getMessage();
    if (strpos($msg, "tbl_drives") !== false && strpos($msg, "doesn't exist") !== false) {
        http_response_code(503);
        echo json_encode(['error' => 'Table tbl_drives does not exist', 'detail' => $msg]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Database error', 'detail' => $msg]);
    }
}

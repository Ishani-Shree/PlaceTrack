<?php
require_once 'cors.php';
require_once 'db.php';

// Ensure extended columns exist (safe to run repeatedly)
$ensureCols = [
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS company_id INT DEFAULT NULL",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS location VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS event_date DATETIME DEFAULT NULL",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS salary_min INT DEFAULT 0",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS salary_max INT DEFAULT 0",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS job_type VARCHAR(50) DEFAULT 'full-time'",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS event_status VARCHAR(50) DEFAULT 'upcoming'",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS registration_deadline DATETIME DEFAULT NULL",
];
foreach ($ensureCols as $sql) {
    try { $pdo->exec($sql); } catch (PDOException $e) { /* already exists */ }
}

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

function formatJob(array $row): array {
    $title = $row['job_title'] ?? $row['job_role'] ?? '';
    $desc  = $row['job_description'] ?? $row['job_details'] ?? '';
    $roles = [];
    if (!empty($title)) {
        $roles[] = [
            'id'           => 'jr-' . $row['id'],
            'title'        => $title,
            'description'  => $desc,
            'requirements' => [],
            'salaryMin'    => (int)($row['salary_min'] ?? 0),
            'salaryMax'    => (int)($row['salary_max'] ?? 0),
            'jobType'      => $row['job_type'] ?? 'full-time',
        ];
    }
    return [
        'id'                   => (string)$row['id'],
        'title'                => $title,
        'companyId'            => $row['company_id'] ? (string)$row['company_id'] : null,
        'companyName'          => $row['cp_name'] ?? '',
        'description'          => $desc,
        'location'             => $row['location'] ?? '',
        'date'                 => $row['event_date'] ?? null,
        'registrationDeadline' => $row['registration_deadline'] ?? null,
        'status'               => $row['event_status'] ?? 'upcoming',
        'jobRoles'             => $roles,
    ];
}

$selectSql = "SELECT j.*, c.cp_name FROM tbl_job_post j LEFT JOIN tbl_company c ON j.company_id = c.id";

switch ($method) {
    case 'GET':
        try {
            if ($id) {
                $stmt = $pdo->prepare("$selectSql WHERE j.id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) { http_response_code(404); echo json_encode(['error' => 'Not found']); exit; }
                echo json_encode(formatJob($row));
            } else {
                $rows = $pdo->query("$selectSql ORDER BY j.id DESC")->fetchAll();
                echo json_encode(array_map('formatJob', $rows));
            }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
        }
        break;

    case 'POST':
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare(
            "INSERT INTO tbl_job_post (job_title, job_description, company_id, location, event_date, salary_min, salary_max, job_type, event_status, registration_deadline)
             VALUES (?,?,?,?,?,?,?,?,?,?)"
        );
        $stmt->execute([
            $b['title'] ?? '', $b['description'] ?? '',
            $b['companyId'] ?? null, $b['location'] ?? '',
            $b['date'] ?? null,
            $b['jobRoles'][0]['salaryMin'] ?? 0,
            $b['jobRoles'][0]['salaryMax'] ?? 0,
            $b['jobRoles'][0]['jobType'] ?? 'full-time',
            $b['status'] ?? 'upcoming',
            $b['registrationDeadline'] ?? null,
        ]);
        $newId = $pdo->lastInsertId();
        $stmt = $pdo->prepare("$selectSql WHERE j.id = ?");
        $stmt->execute([$newId]);
        echo json_encode(formatJob($stmt->fetch()));
        break;

    case 'PUT':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare(
            "UPDATE tbl_job_post SET job_title=?, job_description=?, company_id=?, location=?,
             event_date=?, salary_min=?, salary_max=?, job_type=?, event_status=?, registration_deadline=? WHERE id=?"
        );
        $stmt->execute([
            $b['title'] ?? '', $b['description'] ?? '',
            $b['companyId'] ?? null, $b['location'] ?? '',
            $b['date'] ?? null,
            $b['jobRoles'][0]['salaryMin'] ?? 0,
            $b['jobRoles'][0]['salaryMax'] ?? 0,
            $b['jobRoles'][0]['jobType'] ?? 'full-time',
            $b['status'] ?? 'upcoming',
            $b['registrationDeadline'] ?? null,
            $id,
        ]);
        $stmt = $pdo->prepare("$selectSql WHERE j.id = ?");
        $stmt->execute([$id]);
        echo json_encode(formatJob($stmt->fetch()));
        break;

    case 'DELETE':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $pdo->prepare("DELETE FROM tbl_job_post WHERE id = ?")->execute([$id]);
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}

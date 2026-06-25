<?php
require_once 'cors.php';
require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

function formatCompany(array $row): array {
    return [
        'id'          => (string)$row['id'],
        'name'        => $row['cp_name'] ?? '',
        'industry'    => $row['industry'] ?? 'Technology',
        'location'    => $row['location'] ?? '',
        'website'     => $row['website']  ?? '',
        'description' => $row['company_details'] ?? '',
        'logo'        => null,
        'contactPerson' => [
            'name'     => $row['contact_name']     ?? '',
            'email'    => $row['contact_email']    ?? '',
            'phone'    => $row['contact_phone']    ?? '',
            'position' => $row['contact_position'] ?? '',
        ],
        'status' => $row['status'] ?? 'active',
    ];
}

switch ($method) {
    case 'GET':
        try {
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM tbl_company WHERE id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) { http_response_code(404); echo json_encode(['error' => 'Not found']); exit; }
                echo json_encode(formatCompany($row));
            } else {
                $rows = $pdo->query("SELECT * FROM tbl_company ORDER BY id DESC")->fetchAll();
                echo json_encode(array_map('formatCompany', $rows));
            }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
        }
        break;

    case 'POST':
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare("INSERT INTO tbl_company (cp_name, company_details, can_numbder, industry, location, website, contact_name, contact_email, contact_phone, contact_position, status) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $b['name'] ?? '', $b['description'] ?? '', '',
            $b['industry'] ?? 'Technology', $b['location'] ?? '', $b['website'] ?? '',
            $b['contactPerson']['name']     ?? '',
            $b['contactPerson']['email']    ?? '',
            $b['contactPerson']['phone']    ?? '',
            $b['contactPerson']['position'] ?? '',
            $b['status'] ?? 'active',
        ]);
        $stmt = $pdo->prepare("SELECT * FROM tbl_company WHERE id = ?");
        $stmt->execute([$pdo->lastInsertId()]);
        echo json_encode(formatCompany($stmt->fetch()));
        break;

    case 'PUT':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $b = json_decode(file_get_contents('php://input'), true);
        $stmt = $pdo->prepare(
            "UPDATE tbl_company SET cp_name=?, company_details=?, industry=?, location=?, website=?,
             contact_name=?, contact_email=?, contact_phone=?, contact_position=?, status=? WHERE id=?"
        );
        $stmt->execute([
            $b['name'] ?? '', $b['description'] ?? '',
            $b['industry'] ?? 'Technology', $b['location'] ?? '', $b['website'] ?? '',
            $b['contactPerson']['name']     ?? '',
            $b['contactPerson']['email']    ?? '',
            $b['contactPerson']['phone']    ?? '',
            $b['contactPerson']['position'] ?? '',
            $b['status'] ?? 'active',
            $id,
        ]);
        $stmt = $pdo->prepare("SELECT * FROM tbl_company WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(formatCompany($stmt->fetch()));
        break;

    case 'DELETE':
        if (!$id) { http_response_code(400); echo json_encode(['error' => 'ID required']); exit; }
        $pdo->prepare("DELETE FROM tbl_company WHERE id = ?")->execute([$id]);
        echo json_encode(['success' => true]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
}

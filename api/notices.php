<?php
require_once 'cors.php';
require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];
$id     = $_GET['id'] ?? null;

function formatNotice(array $row): array {
    return [
        'id'         => (string)$row['id'],
        'title'      => $row['title'] ?? '',
        'body'       => $row['body'] ?? '',
        'category'   => $row['category'] ?? '',
        'isPinned'   => (bool)$row['is_pinned'],
        'createdBy'  => $row['created_by'] ?? '',
        'createdAt'  => $row['created_at'] ?? '',
    ];
}

try {
    switch ($method) {
        case 'GET':
            if ($id) {
                $stmt = $pdo->prepare("SELECT * FROM tbl_notices WHERE id = ?");
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) {
                    http_response_code(404);
                    echo json_encode(['error' => 'Not found']);
                    exit;
                }
                echo json_encode(formatNotice($row));
            } else {
                $rows = $pdo->query(
                    "SELECT * FROM tbl_notices ORDER BY is_pinned DESC, created_at DESC"
                )->fetchAll();
                echo json_encode(array_map('formatNotice', $rows));
            }
            break;

        case 'POST':
            $b = json_decode(file_get_contents('php://input'), true);
            $stmt = $pdo->prepare(
                "INSERT INTO tbl_notices (title, body, category, is_pinned, created_by)
                 VALUES (?,?,?,?,?)"
            );
            $stmt->execute([
                $b['title']      ?? '',
                $b['body']       ?? '',
                $b['category']   ?? '',
                isset($b['is_pinned']) ? (int)(bool)$b['is_pinned'] : 0,
                $b['created_by'] ?? '',
            ]);
            $newId = $pdo->lastInsertId();
            $stmt = $pdo->prepare("SELECT * FROM tbl_notices WHERE id = ?");
            $stmt->execute([$newId]);
            http_response_code(201);
            echo json_encode(formatNotice($stmt->fetch()));
            break;

        case 'PUT':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'ID required']);
                exit;
            }
            $b = json_decode(file_get_contents('php://input'), true);
            $stmt = $pdo->prepare(
                "UPDATE tbl_notices SET title = ?, body = ?, category = ?, is_pinned = ?, created_by = ?
                 WHERE id = ?"
            );
            $stmt->execute([
                $b['title']      ?? '',
                $b['body']       ?? '',
                $b['category']   ?? '',
                isset($b['is_pinned']) ? (int)(bool)$b['is_pinned'] : 0,
                $b['created_by'] ?? '',
                $id,
            ]);
            $stmt = $pdo->prepare("SELECT * FROM tbl_notices WHERE id = ?");
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) {
                http_response_code(404);
                echo json_encode(['error' => 'Not found']);
                exit;
            }
            echo json_encode(formatNotice($row));
            break;

        case 'DELETE':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'ID required']);
                exit;
            }
            $stmt = $pdo->prepare("DELETE FROM tbl_notices WHERE id = ?");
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
    if (strpos($msg, "tbl_notices") !== false && strpos($msg, "doesn't exist") !== false) {
        http_response_code(503);
        echo json_encode(['error' => 'Table tbl_notices does not exist', 'detail' => $msg]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Database error', 'detail' => $msg]);
    }
}

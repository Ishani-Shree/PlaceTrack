<?php
require_once 'cors.php';
require_once 'db.php';

// Only GET is supported
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$studentId = isset($_GET['student_id']) ? (int)$_GET['student_id'] : 0;
if ($studentId <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'student_id is required']);
    exit;
}

// ---------------------------------------------------------------------------
// Helpers (same pattern as dashboard.php)
// ---------------------------------------------------------------------------
function safeCount(PDO $pdo, string $sql): int {
    try { return (int)$pdo->query($sql)->fetchColumn(); }
    catch (Exception $e) { return 0; }
}

function safeRows(PDO $pdo, string $sql): array {
    try { return $pdo->query($sql)->fetchAll(); }
    catch (Exception $e) { return []; }
}

// ---------------------------------------------------------------------------
// Ensure optional columns exist so queries never hard-crash on missing columns
// ---------------------------------------------------------------------------
$ensureColumns = [
    "ALTER TABLE students      ADD COLUMN IF NOT EXISTS backlogs  INT           DEFAULT 0",
    "ALTER TABLE tbl_job_post  ADD COLUMN IF NOT EXISTS min_cgpa  DECIMAL(4,2)  DEFAULT 6.00",
    "ALTER TABLE tbl_job_post  ADD COLUMN IF NOT EXISTS max_backlogs INT         DEFAULT 2",
    "ALTER TABLE tbl_job_post  ADD COLUMN IF NOT EXISTS branches  TEXT          DEFAULT NULL",
];
foreach ($ensureColumns as $ddl) {
    try { $pdo->exec($ddl); } catch (Exception $e) {}
}

// ---------------------------------------------------------------------------
// 1. Fetch student
// ---------------------------------------------------------------------------
try {
    $stmt = $pdo->prepare("SELECT id, name, gpa, backlogs FROM students WHERE id = ? LIMIT 1");
    $stmt->execute([$studentId]);
    $student = $stmt->fetch();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to query students table', 'detail' => $e->getMessage()]);
    exit;
}

if (!$student) {
    http_response_code(404);
    echo json_encode(['error' => 'Student not found']);
    exit;
}

$studentCgpa     = (float)($student['gpa']      ?? 0);
$studentBacklogs = (int)  ($student['backlogs']  ?? 0);

// ---------------------------------------------------------------------------
// 2. Fetch all companies with their best (most lenient) job requirements.
//    We LEFT JOIN tbl_job_post so companies with no jobs still appear.
//    We use MAX(min_cgpa) as the "hardest" requirement and MIN(max_backlogs)
//    as the "strictest" limit — i.e. we test against the toughest job posted.
//    If no job exists, fall back to defaults (min_cgpa=6.0, max_backlogs=2).
// ---------------------------------------------------------------------------
$companySql = "
    SELECT
        c.id                                            AS company_id,
        c.cp_name                                       AS company_name,
        COALESCE(c.industry,  'Technology')             AS industry,
        COALESCE(c.location,  '')                       AS location,
        COALESCE(MAX(j.min_cgpa),    6.00)              AS min_cgpa,
        COALESCE(MIN(j.max_backlogs), 2)                AS max_backlogs,
        GROUP_CONCAT(DISTINCT j.branches SEPARATOR ',') AS branches_raw
    FROM tbl_company c
    LEFT JOIN tbl_job_post j ON j.company_id = c.id
    GROUP BY c.id, c.cp_name, c.industry, c.location
    ORDER BY c.id ASC
";

try {
    $companies = $pdo->query($companySql)->fetchAll();
} catch (Exception $e) {
    // tbl_company or tbl_job_post may be missing entirely
    http_response_code(500);
    echo json_encode(['error' => 'Failed to query companies', 'detail' => $e->getMessage()]);
    exit;
}

// ---------------------------------------------------------------------------
// 3. Determine eligibility for each company
// ---------------------------------------------------------------------------
$result = [];

foreach ($companies as $co) {
    $minCgpa     = (float)$co['min_cgpa'];
    $maxBacklogs = (int)  $co['max_backlogs'];

    // Parse branches list (stored as comma-separated text in branches column)
    $branchesRaw = $co['branches_raw'] ?? '';
    $branches    = array_values(array_filter(array_map('trim', explode(',', $branchesRaw))));

    // Evaluate conditions
    $cgpaOk     = $studentCgpa     >= $minCgpa;
    $backlogOk  = $studentBacklogs <= $maxBacklogs;
    $eligible   = $cgpaOk && $backlogOk;

    // Build reason string
    if ($eligible) {
        $reason = 'Eligible';
    } elseif (!$cgpaOk && !$backlogOk) {
        $reason = sprintf(
            'CGPA below requirement (need %.1f, have %.1f) and backlog count exceeds limit (max %d, have %d)',
            $minCgpa, $studentCgpa, $maxBacklogs, $studentBacklogs
        );
    } elseif (!$cgpaOk) {
        $reason = sprintf(
            'CGPA below requirement (need %.1f, have %.1f)',
            $minCgpa, $studentCgpa
        );
    } else {
        $reason = sprintf(
            'Backlog count exceeds limit (max %d, have %d)',
            $maxBacklogs, $studentBacklogs
        );
    }

    $result[] = [
        'companyId'    => (string)$co['company_id'],
        'companyName'  => $co['company_name'] ?? '',
        'industry'     => $co['industry'],
        'location'     => $co['location'],
        'requirements' => [
            'minCgpa'     => $minCgpa,
            'maxBacklogs' => $maxBacklogs,
            'branches'    => $branches,
        ],
        'eligible'     => $eligible,
        'reason'       => $reason,
    ];
}

// ---------------------------------------------------------------------------
// 4. Return JSON
// ---------------------------------------------------------------------------
echo json_encode([
    'studentId'   => (string)$studentId,
    'studentCgpa' => $studentCgpa,
    'studentBacklogs' => $studentBacklogs,
    'companies'   => $result,
]);

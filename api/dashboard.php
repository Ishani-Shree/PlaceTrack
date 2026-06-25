<?php
require_once 'cors.php';
require_once 'db.php';

// Auto-create tbl_applications if missing (so dashboard never crashes)
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS tbl_applications (
        id INT NOT NULL AUTO_INCREMENT,
        student_id INT NOT NULL,
        job_id INT NOT NULL,
        applied_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'pending',
        notes TEXT DEFAULT NULL,
        PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=latin1");
} catch (Exception $e) {}

function safeCount(PDO $pdo, string $sql): int {
    try { return (int)$pdo->query($sql)->fetchColumn(); }
    catch (Exception $e) { return 0; }
}

function safeRows(PDO $pdo, string $sql): array {
    try { return $pdo->query($sql)->fetchAll(); }
    catch (Exception $e) { return []; }
}

$totalStudents  = safeCount($pdo, "SELECT COUNT(*) FROM students");
$totalCompanies = safeCount($pdo, "SELECT COUNT(*) FROM tbl_company");
$totalJobs      = safeCount($pdo, "SELECT COUNT(*) FROM tbl_job_post");
$totalApps      = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications");
$pendingApps    = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications WHERE status = 'pending'");
$reviewingApps  = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications WHERE status = 'reviewing'");
$interviewApps  = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications WHERE status = 'interview'");
$placedStudents = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications WHERE status IN ('accepted','selected')");
$rejectedApps   = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications WHERE status = 'rejected'");

$recentApps = safeRows($pdo,
    "SELECT a.id, COALESCE(s.name,'Unknown') AS student_name, COALESCE(j.job_role,'—') AS job_role,
            COALESCE(c.cp_name,'—') AS cp_name, a.applied_date, a.status
     FROM tbl_applications a
     LEFT JOIN students s ON a.student_id = s.id
     LEFT JOIN tbl_job_post j ON a.job_id = j.id
     LEFT JOIN tbl_company c ON j.company_id = c.id
     ORDER BY a.applied_date DESC LIMIT 8"
);

$upcomingEvents = safeRows($pdo,
    "SELECT j.id, COALESCE(j.job_role,'—') AS job_role,
            COALESCE(c.cp_name,'—') AS cp_name, j.event_date,
            COALESCE(j.event_status,'upcoming') AS event_status
     FROM tbl_job_post j
     LEFT JOIN tbl_company c ON j.company_id = c.id
     ORDER BY j.id DESC LIMIT 5"
);

$statusBreakdown = [];
foreach ([
    ['name'=>'Pending',   'val'=>$pendingApps],
    ['name'=>'Reviewing', 'val'=>$reviewingApps],
    ['name'=>'Interview', 'val'=>$interviewApps],
    ['name'=>'Placed',    'val'=>$placedStudents],
    ['name'=>'Rejected',  'val'=>$rejectedApps],
] as $s) {
    if ($s['val'] > 0) $statusBreakdown[] = ['name' => $s['name'], 'value' => $s['val']];
}

echo json_encode([
    'totalStudents'          => $totalStudents,
    'totalCompanies'         => $totalCompanies,
    'totalEvents'            => $totalJobs,
    'totalApplications'      => $totalApps,
    'pendingApplications'    => $pendingApps,
    'placedStudents'         => $placedStudents,
    'placementRate'          => $totalStudents > 0 ? round(($placedStudents / $totalStudents) * 100, 1) : 0,
    'applicationStatusBreakdown' => $statusBreakdown,
    'recentApplications' => array_map(fn($r) => [
        'id'          => (string)$r['id'],
        'studentName' => $r['student_name'],
        'jobRole'     => $r['job_role'],
        'company'     => $r['cp_name'],
        'date'        => $r['applied_date'],
        'status'      => $r['status'],
    ], $recentApps),
    'upcomingEvents' => array_map(fn($r) => [
        'id'      => (string)$r['id'],
        'title'   => $r['job_role'],
        'company' => $r['cp_name'],
        'date'    => $r['event_date'],
        'status'  => $r['event_status'],
    ], $upcomingEvents),
]);

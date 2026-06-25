<?php
require_once 'cors.php';
require_once 'db.php';

function safeCount(PDO $pdo, string $sql): int {
    try { return (int)$pdo->query($sql)->fetchColumn(); }
    catch (Exception $e) { return 0; }
}

function safeRows(PDO $pdo, string $sql): array {
    try { return $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC); }
    catch (Exception $e) { return []; }
}

// --- Totals ---
$totalStudents  = safeCount($pdo, "SELECT COUNT(*) FROM students");
$totalCompanies = safeCount($pdo, "SELECT COUNT(*) FROM tbl_company");
$totalApps      = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications");
$totalPlaced    = safeCount($pdo, "SELECT COUNT(*) FROM tbl_applications WHERE status IN ('accepted','selected')");
$totalDrives    = safeCount($pdo, "SELECT COUNT(*) FROM tbl_job_post");

// --- Placement Rate ---
$placementRate = $totalStudents > 0 ? round(($totalPlaced / $totalStudents) * 100, 1) : 0;

// --- Package Stats ---
$pkgHighest = 0;
$pkgAverage = 0;
$pkgLowest  = 0;
try {
    $pkgRow = $pdo->query(
        "SELECT MAX(package) AS highest, AVG(package) AS average, MIN(package) AS lowest FROM tbl_offers WHERE package > 0"
    )->fetch(PDO::FETCH_ASSOC);
    if ($pkgRow) {
        $pkgHighest = round((float)($pkgRow['highest'] ?? 0), 2);
        $pkgAverage = round((float)($pkgRow['average'] ?? 0), 2);
        $pkgLowest  = round((float)($pkgRow['lowest']  ?? 0), 2);
    }
} catch (Exception $e) {}

// --- Branch-wise Placement ---
$branchWise = [];
try {
    $rows = $pdo->query(
        "SELECT s.branch,
                COUNT(DISTINCT s.id) AS total,
                COUNT(DISTINCT a.student_id) AS placed
         FROM students s
         LEFT JOIN tbl_applications a
               ON a.student_id = s.id AND a.status IN ('accepted','selected')
         GROUP BY s.branch
         ORDER BY total DESC"
    )->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as $r) {
        $total  = (int)$r['total'];
        $placed = (int)$r['placed'];
        $branchWise[] = [
            'branch' => $r['branch'] ?: 'Unknown',
            'total'  => $total,
            'placed' => $placed,
            'rate'   => $total > 0 ? round(($placed / $total) * 100, 1) : 0,
        ];
    }
} catch (Exception $e) {}

// --- Monthly Applications (last 12 months) ---
$monthlyApplications = [];
try {
    $rows = $pdo->query(
        "SELECT DATE_FORMAT(applied_date, '%b %Y') AS month,
                DATE_FORMAT(applied_date, '%Y-%m')  AS sort_key,
                COUNT(*) AS cnt
         FROM tbl_applications
         WHERE applied_date >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
         GROUP BY sort_key, month
         ORDER BY sort_key ASC"
    )->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as $r) {
        $monthlyApplications[] = [
            'month' => $r['month'],
            'count' => (int)$r['cnt'],
        ];
    }
} catch (Exception $e) {}

// --- Company-wise Hiring (top 10) ---
$companyWiseHiring = [];
try {
    $rows = $pdo->query(
        "SELECT COALESCE(c.cp_name, 'Unknown') AS company,
                COUNT(o.id) AS cnt
         FROM tbl_offers o
         LEFT JOIN tbl_company c ON o.company_id = c.id
         GROUP BY o.company_id, company
         ORDER BY cnt DESC
         LIMIT 10"
    )->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as $r) {
        $companyWiseHiring[] = [
            'company' => $r['company'],
            'count'   => (int)$r['cnt'],
        ];
    }
} catch (Exception $e) {}

// --- Top Skills (parse JSON skills column) ---
$topSkills = [];
try {
    $rows = $pdo->query("SELECT skills FROM students WHERE skills IS NOT NULL AND skills != ''")->fetchAll(PDO::FETCH_ASSOC);
    $skillMap = [];
    foreach ($rows as $r) {
        $decoded = json_decode($r['skills'], true);
        if (is_array($decoded)) {
            $items = $decoded;
        } else {
            // treat as comma-separated plain text
            $items = array_map('trim', explode(',', $r['skills']));
        }
        foreach ($items as $skill) {
            $skill = trim((string)$skill);
            if ($skill === '') continue;
            $skillMap[$skill] = ($skillMap[$skill] ?? 0) + 1;
        }
    }
    arsort($skillMap);
    foreach (array_slice($skillMap, 0, 20, true) as $skill => $count) {
        $topSkills[] = ['skill' => $skill, 'count' => $count];
    }
} catch (Exception $e) {}

// --- Status Breakdown ---
$statusBreakdown = [];
try {
    $rows = $pdo->query(
        "SELECT status AS name, COUNT(*) AS cnt
         FROM tbl_applications
         GROUP BY status
         ORDER BY cnt DESC"
    )->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as $r) {
        $statusBreakdown[] = [
            'name'  => ucfirst($r['name'] ?? 'Unknown'),
            'value' => (int)$r['cnt'],
        ];
    }
} catch (Exception $e) {}

echo json_encode([
    'totals' => [
        'students'     => $totalStudents,
        'companies'    => $totalCompanies,
        'applications' => $totalApps,
        'placed'       => $totalPlaced,
        'drives'       => $totalDrives,
    ],
    'placementRate'      => $placementRate,
    'packageStats'       => [
        'highest' => $pkgHighest,
        'average' => $pkgAverage,
        'lowest'  => $pkgLowest,
    ],
    'branchWise'          => $branchWise,
    'monthlyApplications' => $monthlyApplications,
    'companyWiseHiring'   => $companyWiseHiring,
    'topSkills'           => $topSkills,
    'statusBreakdown'     => $statusBreakdown,
]);

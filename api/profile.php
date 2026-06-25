<?php
require_once 'cors.php';
require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = $_GET['id'] ?? null;

if (!$id) {
    http_response_code(400);
    echo json_encode(['error' => 'Student ID required']);
    exit;
}

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

function fetchStudent(PDO $pdo, string $id): ?array {
    $stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

function fetchSkills(PDO $pdo, string $studentId): array {
    try {
        $stmt = $pdo->prepare("SELECT skill_name, proficiency FROM tbl_student_skills WHERE student_id = ?");
        $stmt->execute([$studentId]);
        return $stmt->fetchAll();
    } catch (PDOException $e) {
        return [];
    }
}

function fetchCertifications(PDO $pdo, string $studentId): array {
    try {
        $stmt = $pdo->prepare("SELECT name, issuer, issue_date, credential_url FROM tbl_certifications WHERE student_id = ?");
        $stmt->execute([$studentId]);
        return $stmt->fetchAll();
    } catch (PDOException $e) {
        return [];
    }
}

function fetchProjects(PDO $pdo, string $studentId): array {
    try {
        $stmt = $pdo->prepare("SELECT title, description, tech_stack, github_url, live_url FROM tbl_projects WHERE student_id = ?");
        $stmt->execute([$studentId]);
        return $stmt->fetchAll();
    } catch (PDOException $e) {
        return [];
    }
}

function buildProfile(PDO $pdo, array $row): array {
    $id = (string)$row['id'];

    $preferredRoles = [];
    if (!empty($row['preferred_roles'])) {
        $decoded = json_decode($row['preferred_roles'], true);
        if (is_array($decoded)) {
            $preferredRoles = $decoded;
        }
    }

    return [
        // Basic
        'id'                  => $id,
        'name'                => $row['name']   ?? '',
        'email'               => $row['email']  ?? '',
        'phone'               => $row['phone']  ?? '',
        'status'              => $row['status'] ?? 'active',

        // Academic
        'degree'              => $row['degree']           ?? '',
        'major'               => $row['major']            ?? '',
        'branch'              => $row['branch']           ?? '',
        'registration_no'     => $row['registration_no']  ?? '',
        'graduation_year'     => isset($row['graduation_year']) ? (int)$row['graduation_year'] : null,
        'cgpa'                => isset($row['gpa']) ? (float)$row['gpa'] : null,
        'backlogs'            => isset($row['backlogs']) ? (int)$row['backlogs'] : 0,
        'percentage_10th'     => isset($row['percentage_10th'])  ? (float)$row['percentage_10th']  : null,
        'percentage_12th'     => isset($row['percentage_12th'])  ? (float)$row['percentage_12th']  : null,

        // Portfolio
        'portfolio_github'     => $row['portfolio_github']     ?? '',
        'portfolio_linkedin'   => $row['portfolio_linkedin']   ?? '',
        'portfolio_leetcode'   => $row['portfolio_leetcode']   ?? '',
        'portfolio_codeforces' => $row['portfolio_codeforces'] ?? '',

        // Derived / relational
        'preferred_roles'     => $preferredRoles,
        'skills'              => fetchSkills($pdo, $id),
        'certifications'      => fetchCertifications($pdo, $id),
        'projects'            => fetchProjects($pdo, $id),
    ];
}

// ------------------------------------------------------------------
// GET
// ------------------------------------------------------------------

if ($method === 'GET') {
    $row = fetchStudent($pdo, $id);
    if (!$row) {
        http_response_code(404);
        echo json_encode(['error' => 'Student not found']);
        exit;
    }
    echo json_encode(buildProfile($pdo, $row));
    exit;
}

// ------------------------------------------------------------------
// PUT
// ------------------------------------------------------------------

if ($method === 'PUT') {
    $row = fetchStudent($pdo, $id);
    if (!$row) {
        http_response_code(404);
        echo json_encode(['error' => 'Student not found']);
        exit;
    }

    $b = json_decode(file_get_contents('php://input'), true);
    if (!is_array($b)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON body']);
        exit;
    }

    // ---- Update core students row --------------------------------
    // Collect only the columns that actually exist; use ALTER TABLE in
    // migrate.php to add any missing ones before calling this endpoint.
    $stmt = $pdo->prepare(
        "UPDATE students SET
            name               = ?,
            email              = ?,
            phone              = ?,
            branch             = ?,
            registration_no    = ?,
            backlogs           = ?,
            percentage_10th    = ?,
            percentage_12th    = ?,
            portfolio_github   = ?,
            portfolio_linkedin = ?,
            portfolio_leetcode  = ?,
            portfolio_codeforces = ?,
            preferred_roles    = ?
         WHERE id = ?"
    );
    $stmt->execute([
        $b['name']                ?? $row['name'],
        $b['email']               ?? $row['email'],
        $b['phone']               ?? $row['phone'],
        $b['branch']              ?? ($row['branch'] ?? ''),
        $b['registration_no']     ?? ($row['registration_no'] ?? ''),
        isset($b['backlogs'])     ? (int)$b['backlogs']         : ($row['backlogs'] ?? 0),
        isset($b['percentage_10th'])  ? (float)$b['percentage_10th']  : ($row['percentage_10th'] ?? null),
        isset($b['percentage_12th'])  ? (float)$b['percentage_12th']  : ($row['percentage_12th'] ?? null),
        $b['portfolio_github']     ?? ($row['portfolio_github'] ?? ''),
        $b['portfolio_linkedin']   ?? ($row['portfolio_linkedin'] ?? ''),
        $b['portfolio_leetcode']   ?? ($row['portfolio_leetcode'] ?? ''),
        $b['portfolio_codeforces'] ?? ($row['portfolio_codeforces'] ?? ''),
        json_encode(isset($b['preferred_roles']) && is_array($b['preferred_roles'])
            ? $b['preferred_roles']
            : json_decode($row['preferred_roles'] ?? '[]', true)),
        $id,
    ]);

    // ---- Skills -------------------------------------------------
    if (isset($b['skills']) && is_array($b['skills'])) {
        try {
            $pdo->prepare("DELETE FROM tbl_student_skills WHERE student_id = ?")->execute([$id]);
            $insSkill = $pdo->prepare(
                "INSERT INTO tbl_student_skills (student_id, skill_name, proficiency) VALUES (?, ?, ?)"
            );
            foreach ($b['skills'] as $skill) {
                if (!empty($skill['skill_name'])) {
                    $insSkill->execute([
                        $id,
                        $skill['skill_name'],
                        $skill['proficiency'] ?? null,
                    ]);
                }
            }
        } catch (PDOException $e) {
            // Table may not exist yet; skip silently so the rest of the update still commits.
        }
    }

    // ---- Certifications -----------------------------------------
    if (isset($b['certifications']) && is_array($b['certifications'])) {
        try {
            $pdo->prepare("DELETE FROM tbl_certifications WHERE student_id = ?")->execute([$id]);
            $insCert = $pdo->prepare(
                "INSERT INTO tbl_certifications (student_id, name, issuer, issue_date, credential_url)
                 VALUES (?, ?, ?, ?, ?)"
            );
            foreach ($b['certifications'] as $cert) {
                if (!empty($cert['name'])) {
                    $insCert->execute([
                        $id,
                        $cert['name'],
                        $cert['issuer']         ?? null,
                        $cert['issue_date']     ?? null,
                        $cert['credential_url'] ?? null,
                    ]);
                }
            }
        } catch (PDOException $e) {
            // Table may not exist yet; skip silently.
        }
    }

    // ---- Projects -----------------------------------------------
    if (isset($b['projects']) && is_array($b['projects'])) {
        try {
            $pdo->prepare("DELETE FROM tbl_projects WHERE student_id = ?")->execute([$id]);
            $insProj = $pdo->prepare(
                "INSERT INTO tbl_projects (student_id, title, description, tech_stack, github_url, live_url)
                 VALUES (?, ?, ?, ?, ?, ?)"
            );
            foreach ($b['projects'] as $proj) {
                if (!empty($proj['title'])) {
                    $insProj->execute([
                        $id,
                        $proj['title'],
                        $proj['description'] ?? null,
                        $proj['tech_stack']  ?? null,
                        $proj['github_url']  ?? null,
                        $proj['live_url']    ?? null,
                    ]);
                }
            }
        } catch (PDOException $e) {
            // Table may not exist yet; skip silently.
        }
    }

    // Return fresh profile
    $updated = fetchStudent($pdo, $id);
    echo json_encode(buildProfile($pdo, $updated));
    exit;
}

// ------------------------------------------------------------------
// Everything else
// ------------------------------------------------------------------

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

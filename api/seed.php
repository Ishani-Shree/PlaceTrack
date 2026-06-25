<?php
require_once 'cors.php';
require_once 'db.php';

$results = [];

// Upsert admin user: admin@test.com / admin123
$adminPass = md5('admin123');
$stmt = $pdo->prepare("SELECT id FROM tbl_users WHERE email = 'admin@test.com'");
$stmt->execute();
if ($stmt->fetch()) {
    $pdo->exec("UPDATE tbl_users SET password = '$adminPass', user_role_id = 1 WHERE email = 'admin@test.com'");
    $results[] = 'Admin user updated: admin@test.com / admin123';
} else {
    $pdo->exec("INSERT INTO tbl_users (first_name, last_name, email, password, user_role_id)
                VALUES ('Admin','User','admin@test.com','$adminPass',1)");
    $results[] = 'Admin user created: admin@test.com / admin123';
}

// Also reset first existing admin (id=1) to a known password
$pdo->exec("UPDATE tbl_users SET password = '$adminPass' WHERE id = 1");
$results[] = 'Existing admin (id=1) password reset to: admin123';

// Run DB migrations (extend tables for React UI)
$migrations = [
    "ALTER TABLE students ADD COLUMN IF NOT EXISTS degree VARCHAR(256) DEFAULT 'Bachelor of Science'",
    "ALTER TABLE students ADD COLUMN IF NOT EXISTS major VARCHAR(256) DEFAULT 'Computer Science'",
    "ALTER TABLE students ADD COLUMN IF NOT EXISTS graduation_year INT DEFAULT 2024",
    "ALTER TABLE students ADD COLUMN IF NOT EXISTS gpa DECIMAL(3,2) DEFAULT 3.00",
    "ALTER TABLE students ADD COLUMN IF NOT EXISTS skills TEXT DEFAULT '[]'",
    "ALTER TABLE students ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active'",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS industry VARCHAR(256) DEFAULT 'Technology'",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS location VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS website VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_name VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_email VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_position VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active'",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS company_id INT DEFAULT NULL",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS location VARCHAR(256) DEFAULT ''",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS event_date DATETIME DEFAULT NULL",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS salary_min INT DEFAULT 0",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS salary_max INT DEFAULT 0",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS job_type VARCHAR(50) DEFAULT 'full-time'",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS event_status VARCHAR(50) DEFAULT 'upcoming'",
    "ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS registration_deadline DATETIME DEFAULT NULL",
    "CREATE TABLE IF NOT EXISTS tbl_applications (
        id INT NOT NULL AUTO_INCREMENT,
        student_id INT NOT NULL,
        job_id INT NOT NULL,
        applied_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'pending',
        notes TEXT DEFAULT NULL,
        PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=latin1",
];

foreach ($migrations as $sql) {
    try {
        $pdo->exec($sql);
        $results[] = 'OK: ' . substr(trim($sql), 0, 50);
    } catch (PDOException $e) {
        $results[] = 'ERR: ' . $e->getMessage();
    }
}

echo json_encode(['success' => true, 'results' => $results], JSON_PRETTY_PRINT);

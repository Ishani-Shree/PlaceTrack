<?php
require_once 'cors.php';
require_once 'db.php';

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

$results = [];
foreach ($migrations as $sql) {
    try {
        $pdo->exec($sql);
        $results[] = ['status' => 'ok', 'sql' => substr(trim($sql), 0, 60)];
    } catch (PDOException $e) {
        $results[] = ['status' => 'error', 'message' => $e->getMessage(), 'sql' => substr(trim($sql), 0, 60)];
    }
}

echo json_encode(['migrations' => $results]);

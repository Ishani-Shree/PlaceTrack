<?php
require_once 'cors.php';
require_once 'db.php';

$migrations = [

// Extend students table with enterprise fields
"ALTER TABLE students ADD COLUMN IF NOT EXISTS registration_no VARCHAR(30) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS branch VARCHAR(100) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS backlogs INT DEFAULT 0",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS percentage_10th DECIMAL(5,2) DEFAULT 0",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS percentage_12th DECIMAL(5,2) DEFAULT 0",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_github VARCHAR(255) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_linkedin VARCHAR(255) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_leetcode VARCHAR(255) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_codeforces VARCHAR(255) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS preferred_roles TEXT DEFAULT NULL",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS placed_package DECIMAL(12,2) DEFAULT NULL",

// Placement drives
"CREATE TABLE IF NOT EXISTS tbl_drives (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  company_id INT DEFAULT NULL,
  venue VARCHAR(255) DEFAULT '',
  event_date DATETIME DEFAULT NULL,
  registration_deadline DATETIME DEFAULT NULL,
  eligibility_cgpa DECIMAL(4,2) DEFAULT 0,
  eligibility_backlogs INT DEFAULT 0,
  eligibility_branch TEXT DEFAULT NULL,
  coordinator_name VARCHAR(100) DEFAULT '',
  coordinator_email VARCHAR(100) DEFAULT '',
  status VARCHAR(50) DEFAULT 'upcoming',
  description TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Notice board
"CREATE TABLE IF NOT EXISTS tbl_notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  body TEXT DEFAULT NULL,
  category VARCHAR(50) DEFAULT 'general',
  is_pinned TINYINT(1) DEFAULT 0,
  created_by INT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Offers
"CREATE TABLE IF NOT EXISTS tbl_offers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT DEFAULT NULL,
  student_id INT NOT NULL,
  company_id INT DEFAULT NULL,
  job_id INT DEFAULT NULL,
  package DECIMAL(12,2) DEFAULT 0,
  offer_date DATE DEFAULT NULL,
  joining_date DATE DEFAULT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  notes TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Interview rounds
"CREATE TABLE IF NOT EXISTS tbl_interview_rounds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL,
  round_number INT DEFAULT 1,
  round_type VARCHAR(50) DEFAULT 'technical',
  scheduled_at DATETIME DEFAULT NULL,
  status VARCHAR(50) DEFAULT 'scheduled',
  feedback TEXT DEFAULT NULL,
  interviewer VARCHAR(100) DEFAULT '',
  meet_link VARCHAR(255) DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Student skills (normalized)
"CREATE TABLE IF NOT EXISTS tbl_student_skills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  skill_name VARCHAR(100) NOT NULL,
  proficiency VARCHAR(50) DEFAULT 'intermediate',
  verified TINYINT(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Certifications
"CREATE TABLE IF NOT EXISTS tbl_certifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  issuer VARCHAR(100) DEFAULT '',
  issue_date DATE DEFAULT NULL,
  credential_url VARCHAR(255) DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Projects portfolio
"CREATE TABLE IF NOT EXISTS tbl_projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  tech_stack VARCHAR(255) DEFAULT '',
  github_url VARCHAR(255) DEFAULT '',
  live_url VARCHAR(255) DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

// Activity / audit logs
"CREATE TABLE IF NOT EXISTS tbl_activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  action VARCHAR(100) DEFAULT '',
  description TEXT DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8",

];

$results = [];
foreach ($migrations as $sql) {
    try {
        $pdo->exec($sql);
        $results[] = ['status' => 'ok', 'sql' => substr($sql, 0, 80)];
    } catch (PDOException $e) {
        $results[] = ['status' => 'error', 'msg' => $e->getMessage(), 'sql' => substr($sql, 0, 80)];
    }
}
echo json_encode(['done' => true, 'results' => $results]);

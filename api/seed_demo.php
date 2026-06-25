<?php
require_once 'cors.php';
require_once 'db.php';

$log = [];

// ── Ensure all tables exist ───────────────────────────────────────────────────
$creates = [
"CREATE TABLE IF NOT EXISTS tbl_notices (
    id INT NOT NULL AUTO_INCREMENT, title VARCHAR(500) NOT NULL,
    body TEXT, category VARCHAR(100) DEFAULT '', is_pinned TINYINT(1) DEFAULT 0,
    created_by VARCHAR(200) DEFAULT '', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

"CREATE TABLE IF NOT EXISTS tbl_drives (
    id INT NOT NULL AUTO_INCREMENT, title VARCHAR(500) NOT NULL,
    company_id INT NOT NULL, venue VARCHAR(500) DEFAULT '',
    event_date DATETIME DEFAULT NULL, registration_deadline DATETIME DEFAULT NULL,
    eligibility_cgpa DECIMAL(4,2) DEFAULT NULL, eligibility_backlogs INT DEFAULT 0,
    eligibility_branch VARCHAR(500) DEFAULT '', coordinator_name VARCHAR(200) DEFAULT '',
    coordinator_email VARCHAR(200) DEFAULT '', status VARCHAR(50) DEFAULT 'upcoming',
    description TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

"CREATE TABLE IF NOT EXISTS tbl_offers (
    id INT NOT NULL AUTO_INCREMENT, application_id INT DEFAULT NULL,
    student_id INT NOT NULL, company_id INT NOT NULL, job_id INT DEFAULT NULL,
    package VARCHAR(100) DEFAULT '', offer_date DATE DEFAULT NULL,
    joining_date DATE DEFAULT NULL, status VARCHAR(50) DEFAULT 'pending',
    notes TEXT DEFAULT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

"CREATE TABLE IF NOT EXISTS tbl_applications (
    id INT NOT NULL AUTO_INCREMENT, student_id INT NOT NULL, job_id INT NOT NULL,
    applied_date DATETIME DEFAULT CURRENT_TIMESTAMP, status VARCHAR(50) DEFAULT 'pending',
    notes TEXT DEFAULT NULL, PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",

"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS job_title VARCHAR(500) DEFAULT ''",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS job_description TEXT",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS company_id INT DEFAULT NULL",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS location VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS event_date DATETIME DEFAULT NULL",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS salary_min INT DEFAULT 0",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS salary_max INT DEFAULT 0",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS job_type VARCHAR(50) DEFAULT 'full-time'",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS event_status VARCHAR(50) DEFAULT 'upcoming'",
"ALTER TABLE tbl_job_post ADD COLUMN IF NOT EXISTS registration_deadline DATETIME DEFAULT NULL",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS industry VARCHAR(256) DEFAULT 'Technology'",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS location VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS website VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_name VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_email VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS contact_position VARCHAR(256) DEFAULT ''",
"ALTER TABLE tbl_company ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active'",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS branch VARCHAR(256) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS registration_no VARCHAR(100) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS backlogs INT DEFAULT 0",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS percentage_10th DECIMAL(5,2) DEFAULT NULL",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS percentage_12th DECIMAL(5,2) DEFAULT NULL",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_github VARCHAR(500) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_linkedin VARCHAR(500) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_leetcode VARCHAR(500) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS portfolio_codeforces VARCHAR(500) DEFAULT ''",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS preferred_roles TEXT DEFAULT NULL",
"ALTER TABLE students ADD COLUMN IF NOT EXISTS placed_package VARCHAR(100) DEFAULT NULL",
];
foreach ($creates as $sql) {
    try { $pdo->exec($sql); $log[] = 'OK: ' . substr(trim($sql), 0, 60);
    } catch (PDOException $e) { $log[] = 'ERR: ' . $e->getMessage(); }
}

// ── Clear old data (FK-safe order) ───────────────────────────────────────────
$pdo->exec("SET FOREIGN_KEY_CHECKS = 0");
foreach (['tbl_offers','tbl_applications','tbl_drives','tbl_notices','tbl_job_post','tbl_company','students','tbl_users'] as $t) {
    try { $pdo->exec("TRUNCATE TABLE $t"); $log[] = "Cleared: $t";
    } catch (PDOException $e) { $log[] = "Skip: $t"; }
}
$pdo->exec("SET FOREIGN_KEY_CHECKS = 1");

$p = md5('admin123');
$p2 = md5('officer123');
$p3 = md5('recruiter123');
$p4 = md5('student123');

// ── USERS ─────────────────────────────────────────────────────────────────────
$pdo->exec("INSERT INTO tbl_users (id,first_name,last_name,email,password,user_role_id) VALUES
(1,'Admin','User','admin@test.com','$p',1),
(2,'Placement','Officer','officer@test.com','$p2',3),
(3,'Talent','Recruiter','recruiter@test.com','$p3',2),
(4,'Aarav','Sharma','student@test.com','$p4',4)");
$log[] = 'Users seeded (4)';

// ── COMPANIES ─────────────────────────────────────────────────────────────────
$pdo->exec("INSERT INTO tbl_company
  (id,cp_name,company_details,can_numbder,industry,location,website,contact_name,contact_email,contact_phone,contact_position,status) VALUES
(1,'Google India','Global leader in internet services, AI, and cloud computing. India operations focus on Search, Cloud, and hardware R&D.','9876543210','Technology','Hyderabad, Telangana','https://careers.google.com','Pradeep Nair','pradeep.nair@google.com','9876543210','University Relations Head','active'),
(2,'Microsoft India','Microsoft India drives digital transformation through Azure, Office 365, LinkedIn, and GitHub across enterprises and startups.','9876543211','Technology','Bengaluru, Karnataka','https://careers.microsoft.com','Shalini Kumar','shalini.kumar@microsoft.com','9876543211','Campus Recruitment Lead','active'),
(3,'Amazon India','Amazon India engineering hub powers global products including AWS, Alexa, Prime, and Kindle.','9876543212','E-commerce / Technology','Hyderabad, Telangana','https://amazon.jobs','Roshan Mehta','roshan.mehta@amazon.com','9876543212','Talent Acquisition Manager','active'),
(4,'Infosys Limited','India second-largest IT company. Known for enterprise solutions, consulting, and digital transformation projects.','9876543213','IT Services','Bengaluru, Karnataka','https://infosys.com/careers','Anita Krishnan','anita.k@infosys.com','9876543213','Recruitment Head','active'),
(5,'Tata Consultancy Services','TCS is India largest IT services company, operating in 46 countries with expertise across all industry verticals.','9876543214','IT Services','Mumbai, Maharashtra','https://tcs.com/careers','Rajiv Bose','rajiv.bose@tcs.com','9876543214','Campus Relations Manager','active'),
(6,'Wipro Technologies','Wipro delivers technology services and consulting to global clients across banking, healthcare, retail, and manufacturing.','9876543215','IT Services','Bengaluru, Karnataka','https://wipro.com/careers','Deepa Menon','deepa.menon@wipro.com','9876543215','HR Recruiter','active'),
(7,'Deloitte India','Big-4 consulting firm offering technology, strategy, analytics, and risk advisory services across sectors.','9876543216','Consulting / Technology','Mumbai, Maharashtra','https://deloitte.com/in/careers','Abhishek Rao','abhishek.rao@deloitte.com','9876543216','Campus Hiring Lead','active'),
(8,'Accenture India','Fortune 500 global consulting and services company with a massive India technology center driving innovation.','9876543217','IT Consulting','Bengaluru, Karnataka','https://accenture.com/in/careers','Sunita Pillai','sunita.pillai@accenture.com','9876543217','Talent Acquisition Partner','active')");
$log[] = 'Companies seeded (8)';

// ── STUDENTS ──────────────────────────────────────────────────────────────────
// Student id=4 is linked to student@test.com in tbl_users
$pdo->exec("INSERT INTO students
  (id,name,email,phone,degree,major,graduation_year,gpa,skills,status,branch,registration_no,backlogs,percentage_10th,percentage_12th,portfolio_github,portfolio_linkedin,preferred_roles,placed_package) VALUES
(1,'Priya Patel','priya.patel@college.edu','9000000001','Bachelor of Technology','Information Technology',2025,9.10,'[\"React\",\"TypeScript\",\"Node.js\",\"MongoDB\",\"Tailwind CSS\"]','active','IT','IT2021001',0,94.20,91.00,'https://github.com/priyapatel','https://linkedin.com/in/priyapatel','[\"Frontend Developer\",\"Full Stack Developer\"]',NULL),
(2,'Rahul Verma','rahul.verma@college.edu','9000000002','Bachelor of Technology','Computer Science Engineering',2025,7.80,'[\"Java\",\"Spring Boot\",\"MySQL\",\"REST APIs\",\"Docker\"]','active','CSE','CS2021002',0,78.50,82.00,'https://github.com/rahulverma','https://linkedin.com/in/rahulverma','[\"Backend Developer\",\"Java Developer\"]',NULL),
(3,'Ananya Singh','ananya.singh@college.edu','9000000003','Bachelor of Technology','Electronics & Communication',2025,8.20,'[\"C++\",\"Embedded Systems\",\"MATLAB\",\"Python\",\"FPGA\"]','active','ECE','EC2021003',0,89.00,85.50,'https://github.com/ananyasingh','https://linkedin.com/in/ananyasingh','[\"Embedded Engineer\",\"VLSI Engineer\"]',1200000),
(4,'Aarav Sharma','student@test.com','9000000004','Bachelor of Technology','Computer Science Engineering',2025,8.70,'[\"Python\",\"Machine Learning\",\"Django\",\"TensorFlow\",\"SQL\"]','active','CSE','CS2021004',0,92.00,88.00,'https://github.com/aaravsharma','https://linkedin.com/in/aaravsharma','[\"ML Engineer\",\"Backend Developer\",\"Data Scientist\"]',NULL),
(5,'Rohan Gupta','rohan.gupta@college.edu','9000000005','Bachelor of Technology','Computer Science Engineering',2025,9.30,'[\"Data Science\",\"TensorFlow\",\"Python\",\"Spark\",\"Tableau\"]','active','CSE','CS2021005',0,96.00,94.50,'https://github.com/rohangupta','https://linkedin.com/in/rohangupta','[\"Data Scientist\",\"ML Engineer\",\"AI Researcher\"]',2800000),
(6,'Kavya Reddy','kavya.reddy@college.edu','9000000006','Bachelor of Technology','Information Technology',2025,8.50,'[\"React\",\"Vue.js\",\"Firebase\",\"GraphQL\",\"AWS\"]','active','IT','IT2021006',0,90.00,87.00,'https://github.com/kavyareddy','https://linkedin.com/in/kavyareddy','[\"Frontend Developer\",\"React Developer\"]',NULL),
(7,'Arjun Kumar','arjun.kumar@college.edu','9000000007','Bachelor of Technology','Computer Science Engineering',2025,7.50,'[\"Android\",\"Kotlin\",\"Java\",\"Firebase\",\"REST APIs\"]','active','CSE','CS2021007',1,75.00,79.00,'https://github.com/arjunkumar','https://linkedin.com/in/arjunkumar','[\"Android Developer\",\"Mobile Developer\"]',NULL),
(8,'Sneha Nair','sneha.nair@college.edu','9000000008','Bachelor of Technology','Computer Science Engineering',2025,8.90,'[\"MERN Stack\",\"DevOps\",\"Docker\",\"CI/CD\",\"AWS\"]','active','CSE','CS2021008',0,93.00,91.00,'https://github.com/snehanair','https://linkedin.com/in/snehanair','[\"Full Stack Developer\",\"DevOps Engineer\"]',2200000),
(9,'Vikram Joshi','vikram.joshi@college.edu','9000000009','Bachelor of Technology','Information Technology',2025,8.00,'[\"AWS\",\"Cloud Architecture\",\"Terraform\",\"Kubernetes\",\"Python\"]','active','IT','IT2021009',0,82.00,84.00,'https://github.com/vikramjoshi','https://linkedin.com/in/vikramjoshi','[\"Cloud Engineer\",\"DevOps Engineer\"]',NULL),
(10,'Meera Iyer','meera.iyer@college.edu','9000000010','Bachelor of Technology','Computer Science Engineering',2025,9.00,'[\"AI\",\"NLP\",\"Python\",\"PyTorch\",\"Research\"]','active','CSE','CS2021010',0,91.00,89.00,'https://github.com/meeraiyer','https://linkedin.com/in/meeraiyer','[\"AI Researcher\",\"NLP Engineer\"]',NULL),
(11,'Dev Sharma','dev.sharma@college.edu','9000000011','Bachelor of Technology','Artificial Intelligence & ML',2025,8.60,'[\"Python\",\"Deep Learning\",\"OpenCV\",\"Scikit-learn\",\"FastAPI\"]','active','AIML','AI2021011',0,88.00,86.00,'https://github.com/devsharma','https://linkedin.com/in/devsharma','[\"ML Engineer\",\"Data Scientist\"]',NULL),
(12,'Pooja Agarwal','pooja.agarwal@college.edu','9000000012','Bachelor of Technology','Computer Science Engineering',2025,7.90,'[\"PHP\",\"Laravel\",\"JavaScript\",\"MySQL\",\"Vue.js\"]','active','CSE','CS2021012',0,80.00,83.00,'https://github.com/poojagarwal','https://linkedin.com/in/poojagarwal','[\"Backend Developer\",\"PHP Developer\"]',NULL)");
$log[] = 'Students seeded (12)';

// ── JOB POSTINGS ──────────────────────────────────────────────────────────────
$pdo->exec("INSERT INTO tbl_job_post
  (id,job_title,job_description,qualification,company_id,location,event_date,salary_min,salary_max,job_type,event_status,registration_deadline) VALUES
(1,'Software Engineer (SWE-I)','Design, develop and scale systems serving billions of users. Work on large-scale distributed systems across Google India R&D.','B.Tech CSE/IT/AIML, 7.5+ CGPA, No backlogs',1,'Hyderabad, Telangana','2025-08-15 10:00:00',1800000,2400000,'full-time','upcoming','2025-07-31 23:59:59'),
(2,'Senior Data Analyst','Drive insights from large datasets, build dashboards and automate reports. Present findings to leadership using SQL and Power BI.','B.Tech any branch, 7.0+ CGPA, SQL proficiency',2,'Bengaluru, Karnataka','2025-07-25 09:00:00',1500000,2000000,'full-time','ongoing','2025-07-20 23:59:59'),
(3,'SDE-1 Backend Engineer','Build scalable microservices powering Amazon Prime, AWS, and Alexa. Own features end-to-end from design to deployment.','B.Tech CSE/IT, 7.5+ CGPA, Strong DSA skills',3,'Hyderabad, Telangana','2025-09-10 10:00:00',2000000,2800000,'full-time','upcoming','2025-08-25 23:59:59'),
(4,'Systems Engineer','Work on enterprise application development, testing and maintenance for global clients. 6-month training provided.','B.Tech any branch, 6.5+ CGPA, No active backlogs',4,'Bengaluru, Karnataka','2025-07-18 09:00:00',350000,500000,'full-time','ongoing','2025-07-15 23:59:59'),
(5,'Business Technology Analyst','Work on digital transformation, data analytics and cloud-based solutions for Fortune 500 clients.','B.Tech CSE/IT/AIML, 7.0+ CGPA',7,'Mumbai, Maharashtra','2025-08-05 10:00:00',600000,900000,'full-time','upcoming','2025-07-28 23:59:59'),
(6,'Software Developer – .NET','6 months paid training on .NET, Angular, and cloud. Exposure to global client projects across 46 countries.','B.Tech any branch, 60%+ aggregate, No backlogs',5,'Pan India','2025-07-30 09:00:00',350000,700000,'full-time','upcoming','2025-07-22 23:59:59'),
(7,'Full Stack Developer','Build end-to-end features for enterprise applications using React and Node.js. Agile teams with cloud and DevOps exposure.','B.Tech CSE/IT, 6.5+ CGPA, React/Node.js preferred',6,'Bengaluru, Karnataka','2025-07-10 09:00:00',600000,1000000,'full-time','ongoing','2025-07-05 23:59:59'),
(8,'Associate Software Engineer','Technology practice across Java, Python, cloud and AI/ML. Structured 3-month onboarding and mentorship program.','B.Tech any branch, 6.0+ CGPA',8,'Bengaluru, Karnataka','2025-06-20 10:00:00',700000,1200000,'full-time','closed','2025-06-10 23:59:59')");
$log[] = 'Job postings seeded (8)';

// ── PLACEMENT DRIVES ──────────────────────────────────────────────────────────
$pdo->exec("INSERT INTO tbl_drives
  (id,title,company_id,venue,event_date,registration_deadline,eligibility_cgpa,eligibility_backlogs,eligibility_branch,coordinator_name,coordinator_email,status,description) VALUES
(1,'Google On-Campus Placement Drive 2025',
 1,'Seminar Hall A, Main Campus','2025-08-15 10:00:00','2025-07-31 23:59:59',
 7.50,0,'CSE,IT,AIML','Dr. Priya Menon','placements@college.edu','upcoming',
 'Google will conduct an on-campus drive for the SWE-I role. Process includes online coding test (2 hours), 2 technical rounds, and 1 Googleyness round. All CSE/IT/AIML students with 7.5+ CGPA and no active backlogs are eligible.'),

(2,'TCS National Qualifier Test (NQT) 2025',
 5,'Computer Lab Block B, Campus','2025-07-30 09:00:00','2025-07-22 23:59:59',
 6.00,2,'CSE,IT,ECE,AIML,Mechanical','Prof. Arun Pillai','tnq@college.edu','upcoming',
 'TCS NQT is a national qualifier for TCS placement. The test covers Verbal Ability, Reasoning, Quantitative Aptitude, and a Coding section. Eligible students from all branches with 60%+ in 10th, 12th, and graduation.'),

(3,'Infosys Recruitment Drive',
 4,'Auditorium, Campus','2025-07-18 09:00:00','2025-07-15 23:59:59',
 6.50,0,'CSE,IT,ECE,AIML','Ms. Renu Kapoor','infosys.drive@college.edu','ongoing',
 'Infosys is conducting an off-campus drive for Systems Engineer roles. The selection process includes InfyTQ assessment, online test, and HR interview. No active backlogs required.'),

(4,'Deloitte Consulting & Technology Drive',
 7,'Innovation Lab, Campus','2025-08-05 10:00:00','2025-07-28 23:59:59',
 7.00,0,'CSE,IT,AIML','Dr. Suresh Kumar','deloitte.hr@college.edu','upcoming',
 'Deloitte India is hiring for Business Technology Analyst roles. The drive includes a aptitude & reasoning test, group discussion, technical interview, and HR round. Looking for students with strong communication and analytical skills.')");
$log[] = 'Drives seeded (4)';

// ── APPLICATIONS ──────────────────────────────────────────────────────────────
$pdo->exec("INSERT INTO tbl_applications (id,student_id,job_id,applied_date,status,notes) VALUES
(1,4,1,'2025-07-10 14:30:00','interview','Cleared online assessment. Technical round 1 scheduled for July 22.'),
(2,4,2,'2025-07-12 11:00:00','reviewing','Application under review by the hiring team.'),
(3, 5,3,'2025-07-08 09:00:00','accepted','Received verbal offer. Formal offer letter expected next week.'),
(4, 5,1,'2025-07-11 10:00:00','interview','Completed 2 technical rounds. Waiting for Googleyness round schedule.'),
(5, 8,7,'2025-07-05 16:00:00','accepted','Offer accepted. Joining date: August 1, 2025.'),
(6, 8,5,'2025-07-15 12:00:00','reviewing','Resume shortlisted. Aptitude test scheduled for July 20.'),
(7, 1,2,'2025-07-13 10:30:00','interview','Cleared aptitude and GD round. HR interview tomorrow.'),
(8, 6,7,'2025-07-06 09:30:00','pending','Applied via college portal.'),
(9, 6,5,'2025-07-16 11:00:00','pending','Applied. Awaiting shortlisting.'),
(10,2,4,'2025-07-14 10:00:00','reviewing','Resume reviewed. Online test link sent.'),
(11,2,6,'2025-07-17 09:00:00','pending','Applied. Test scheduled July 30.'),
(12,9,7,'2025-07-06 14:00:00','rejected','Did not clear technical coding round.'),
(13,9,6,'2025-07-17 10:00:00','pending','Applied. Waiting for test date.'),
(14,10,1,'2025-07-11 09:00:00','interview','Cleared online test with a strong score. Technical rounds pending.'),
(15,11,2,'2025-07-13 15:00:00','reviewing','Profile under review.'),
(16,12,4,'2025-07-14 12:00:00','pending','Applied. Awaiting further communication.'),
(17,3,8,'2025-06-15 10:00:00','accepted','Offer extended and accepted.'),
(18,7,4,'2025-07-14 11:30:00','reviewing','Application received.')");
$log[] = 'Applications seeded (18)';

// ── OFFERS ────────────────────────────────────────────────────────────────────
$pdo->exec("INSERT INTO tbl_offers
  (id,application_id,student_id,company_id,job_id,package,offer_date,joining_date,status,notes) VALUES
(1,3,5,3,3,2800000,'2025-07-20','2025-09-15','accepted','Amazon SDE-1 offer. Rohan Gupta selected after 3 rounds of interviews. Exceptional performance in DSA and system design.'),
(2,5,8,6,7,2200000,'2025-07-08','2025-08-01','accepted','Wipro Full Stack Developer offer. Sneha Nair demonstrated excellent MERN stack and DevOps knowledge.'),
(3,17,3,8,8,1200000,'2025-06-25','2025-08-01','accepted','Accenture Associate Software Engineer offer. Ananya Singh placed after strong performance in all rounds.'),
(4,4,5,1,1,2800000,'2025-07-25','2025-09-20','pending','Google SWE-I verbal offer to Rohan Gupta pending formal letter.')");
$log[] = 'Offers seeded (4)';

// ── NOTICES (prepared statements to avoid encoding issues) ────────────────────
$noticeStmt = $pdo->prepare(
    "INSERT INTO tbl_notices (title,body,category,is_pinned,created_by) VALUES (?,?,?,?,?)"
);
$notices = [
    [
        'Placement Season 2025 - Officially Open!',
        "Placement Season 2025 is now officially open. 25+ top companies confirmed.\n\nOffers extended:\n- Rohan Gupta: Amazon SDE-1 - 28 LPA\n- Sneha Nair: Wipro Full Stack - 22 LPA\n- Ananya Singh: Accenture ASE - 12 LPA\n\nComplete your PlaceTrack profile, upload your resume, and register for upcoming drives.",
        'general', 1, 2
    ],
    [
        'Google On-Campus Drive - Aug 15 | Register by July 31',
        "Google India visits campus Aug 15 for Software Engineer (SWE-I) roles, package 18-24 LPA.\n\nEligibility:\n- CSE / IT / AIML branches only\n- CGPA 7.5 or above\n- No active backlogs\n\nSelection Process:\n1. Online Coding Test (2 hrs, HackerRank)\n2. Technical Round 1 - DSA & Problem Solving\n3. Technical Round 2 - System Design\n4. Googleyness & Leadership Round\n\nRegister on PlaceTrack before July 31. No late registrations accepted.",
        'general', 1, 2
    ],
    [
        'Professional Dress Code for Placement Drives',
        "All students attending placement drives must wear formal attire.\n\nMales: Formal shirt (white/light blue), dark trousers, leather shoes.\nFemales: Formal kurta/salwar or shirt and trousers.\n\nCarry the following:\n- 5 printed copies of your updated resume\n- Photo ID (Aadhaar / College ID)\n- Marksheets - 10th, 12th, and semester-wise\n- 4 passport-size photographs\n\nStudents not following dress code may be denied entry to the placement venue.",
        'general', 0, 2
    ],
    [
        'CGPA Freeze Date - July 25, 2025',
        "July 25, 2025 is the official CGPA freeze date for all final-year students.\n\nYour CGPA as of this date will be submitted to all recruiting companies. Ensure your academic records are accurate on PlaceTrack.\n\nStudents with pending grade corrections must contact the Examination Department before July 20, 2025.",
        'academic', 0, 2
    ],
    [
        'Mock Aptitude & Coding Tests - Starting July 20',
        "The Training & Placement Cell has arranged mock tests to prepare students for placement assessments.\n\nSchedule:\n- July 20: Quantitative Aptitude & Logical Reasoning (2 hrs)\n- July 22: Verbal Ability & Reading Comprehension (1.5 hrs)\n- July 24: Coding Assessment - LeetCode style (2 hrs)\n\nVenue: Computer Lab Block B\nAttendance is optional but strongly recommended. Individual results will be shared privately.",
        'general', 0, 2
    ],
    [
        'Pre-Placement Talk - Infosys | July 16, 4:00 PM',
        "Infosys will conduct a Pre-Placement Talk on July 16, 2025 at 4:00 PM in Auditorium Hall.\n\nTopics:\n- Company overview and culture\n- Roles and responsibilities for Systems Engineers\n- Complete selection process walkthrough\n- Q&A session with Infosys HR panel\n\nAll students registered for the Infosys drive must attend. Other interested students are also welcome.",
        'general', 0, 2
    ],
];
foreach ($notices as $n) {
    $noticeStmt->execute($n);
}
$log[] = 'Notices seeded (6)';

// ── Done ──────────────────────────────────────────────────────────────────────
echo json_encode([
    'success' => true,
    'summary' => [
        'users'        => 4,
        'companies'    => 8,
        'students'     => 12,
        'jobs'         => 8,
        'drives'       => 4,
        'applications' => 18,
        'offers'       => 4,
        'notices'      => 6,
    ],
    'credentials' => [
        'admin'    => 'admin@test.com / admin123',
        'officer'  => 'officer@test.com / officer123',
        'recruiter'=> 'recruiter@test.com / recruiter123',
        'student'  => 'student@test.com / student123  (Aarav Sharma, CSE, CGPA 8.7)',
    ],
    'log' => $log,
], JSON_PRETTY_PRINT);

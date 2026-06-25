# PlaceTrack — Placement Management System

A full-stack college placement management platform with four role-based portals (Admin, Student, Recruiter, Placement Officer), built with **React 18 + TypeScript** on the frontend and **PHP 8.2 + MySQL** on the backend.

---

## Screenshots

### Landing Page
![Landing Page](visuals/Landing-pg.png)

### Admin Dashboard
![Admin Dashboard](visuals/admin-Dashboard.png)

### Student Dashboard
![Student Dashboard](visuals/Stud_Dashboard.png)

### Placement Officer Dashboard
![Placement Officer Dashboard](visuals/Placem-Officer-Dash.png)

### Recruiter Dashboard
![Recruiter Dashboard](visuals/Recruiter_Dashboard.png)

### Job Portal
![Job Portal](visuals/Job-Portal.png)

---

## Tech Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Frontend   | React 18, TypeScript, Vite, Tailwind CSS        |
| Routing    | React Router v6                                 |
| Charts     | Recharts                                        |
| Icons      | Lucide React                                    |
| Backend    | PHP 8.2, PDO                                    |
| Database   | MySQL                                           |
| Auth       | Session-based (PHP sessions)                    |
| Dev Server | Vite (port 5173) proxying to PHP (port 8000)    |

---

## Features

### Student Portal
- Dashboard with placement stats and recent activity
- **Job Portal** — browse and apply to open positions
- **Application Tracker** — timeline view of each application stage
- **AI Resume Analysis** — ATS score, keyword gaps, and improvement suggestions
- **Interview Prep** — company-specific question banks and tips
- **Eligibility Checker** — check drive eligibility based on CGPA and backlogs
- **My Offers** — view accepted/pending placement offers
- **Profile** — manage personal and academic information

### Recruiter Portal
- Post and manage job openings
- View and shortlist applicants
- Extend placement offers

### Placement Officer Portal
- Overview statistics and placement analytics
- Manage students, companies, drives, and notices
- Monitor applications and placement outcomes

### Admin Portal
- Full CRUD for students, companies, jobs, applications, offers
- Notice board management
- Analytics dashboard with placement trends
- Drive / event scheduling

---

## Project Structure

```
placement-app/
├── api/                    # PHP REST API
│   ├── db.php              # PDO database connection
│   ├── cors.php            # CORS headers
│   ├── login.php           # Authentication
│   ├── register.php        # Student registration
│   ├── students.php        # Students CRUD
│   ├── companies.php       # Companies CRUD
│   ├── jobs.php            # Jobs / events CRUD
│   ├── applications.php    # Applications CRUD
│   ├── drives.php          # Placement drives
│   ├── offers.php          # Placement offers
│   ├── notices.php         # Notice board
│   ├── analytics.php       # Stats & analytics
│   ├── dashboard.php       # Dashboard summary
│   ├── config.php          # API keys (not committed)
│   └── seed_demo.php       # Demo data seeder
├── frontend/               # React + TypeScript app
│   ├── src/
│   │   ├── pages/          # One file per route / page
│   │   ├── components/     # Shared UI components
│   │   ├── context/        # AuthContext
│   │   ├── layouts/        # MainLayout (sidebar + topbar)
│   │   └── services/
│   │       └── api.ts      # Typed API client
│   ├── vite.config.ts      # Vite + proxy config
│   └── package.json
├── visuals/                # Screenshots for this README
├── uploads/                # Student CV uploads (git-ignored)
├── start.bat               # One-click dev server launcher
└── demo.sql                # Database schema + seed data
```

---

## Setup & Installation

### Prerequisites
- PHP 8.1+ with PDO and MySQL extensions enabled
- MySQL 5.7+ (or MariaDB 10.4+)
- Node.js 18+

### 1. Clone the repo
```bash
git clone https://github.com/your-username/placement-app.git
cd placement-app
```

### 2. Create the database
```sql
CREATE DATABASE demo;
```
Then import the schema:
```bash
mysql -u root demo < demo.sql
```

### 3. Start the PHP API server
```bash
php -S localhost:8000
```

### 4. Start the frontend dev server
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

> Alternatively, double-click `start.bat` to launch both servers at once.

### 5. Seed demo data
Visit `http://localhost:8000/api/seed_demo.php` once in your browser to populate realistic demo students, companies, jobs, and applications.

---

## Demo Accounts

| Role               | Email                    | Password      |
|--------------------|--------------------------|---------------|
| Admin              | admin@test.com           | admin123      |
| Placement Officer  | officer@test.com         | officer123    |
| Recruiter          | recruiter@test.com       | recruiter123  |
| Student            | student@test.com         | student123    |

---

## API Endpoints

| Method          | Endpoint                  | Description              |
|-----------------|---------------------------|--------------------------|
| POST            | `/api/login.php`          | Authenticate user        |
| POST            | `/api/register.php`       | Register new student     |
| GET/POST/PUT/DELETE | `/api/students.php`   | Students CRUD            |
| GET/POST/PUT/DELETE | `/api/companies.php`  | Companies CRUD           |
| GET/POST/PUT/DELETE | `/api/jobs.php`       | Jobs / events CRUD       |
| GET/POST/PUT    | `/api/applications.php`   | Applications             |
| GET/POST/PUT/DELETE | `/api/drives.php`     | Placement drives         |
| GET/POST/PUT    | `/api/offers.php`         | Placement offers         |
| GET/POST/PUT/DELETE | `/api/notices.php`    | Notice board             |
| GET             | `/api/analytics.php`      | Analytics summary        |
| GET             | `/api/dashboard.php`      | Dashboard stats          |

Pass `?id=X` on single-record GET / PUT / DELETE requests.  
Pass `?student_id=X` on `/api/applications.php` and `/api/offers.php` to filter by student.

---

## License

MIT — free to use, modify, and distribute.

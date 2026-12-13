# ISLCMS

**Integrated Student Life Cycle Management System**

ISLCMS helps college administrators manage a student's journey from admission to graduation and alumni engagement. Students can sign in to check their own attendance, grades, fees and exam schedules.

[Open the live portal](https://islcms.onrender.com/login) · [Screenshots](#screenshots) · [Check service health](https://islcms.onrender.com/healthz) · [Deployment guide](DEPLOY.md)

## What you can do

| Area | Administrator | Student |
| --- | --- | --- |
| Admissions and accounts | Track leads, process applications, enroll students and link accounts | View profile and change password |
| Academics | Manage courses, record attendance and marks, schedule exams | Review attendance, results, grades and the exam timetable |
| Campus and finance | Manage hostel records, record fee payments and publish announcements | Check outstanding fees and read announcements |
| Careers and progress | Review academic risk, track placements and manage alumni records | View academic progress and placement details |

The admin sidebar collapses into a menu on screens up to 900 pixels wide. On small screens, swipe inside wide tables to see additional columns.

## Faculty access

1. In Academics, create the course. Under **Faculty Accounts**, create the teacher's login and share the initial password privately.
2. Choose the course, select the teacher and check the enrolled students. Save course access. A faculty email in Academics alone grants no access.
3. The teacher signs in at /login, changes their password and opens the assigned class. Select a date and mark each student present or absent. Selecting another status corrects that day's entry.

The faculty register tracks one entry per course, student and day. Its percentages cover entries in that register. The student dashboard also counts legacy admin entries, so avoid recording the same class through both screens. Faculty can read current university and faculty notices for their departments. Administrators can remove an assignment or disable an account to revoke access.

To delete a faculty login permanently, disable it in **Faculty Accounts**, reassign or unassign any courses and save those changes. Select **Delete permanently**, type the account email and select **Confirm deletion**. This preserves student records and past attendance.

## Screenshots

The sign-in pages are from the live site. The other screenshots show the production build with fictional records to protect student privacy. Select an image to see it at full size.

### Desktop view

| Sign in | Admin dashboard | Navigation menu | Analytics and insights | Student portal |
| --- | --- | --- | --- | --- |
| [![ISLCMS sign-in page with email and password fields](docs/screenshots/login.jpg)](docs/screenshots/login.jpg) | [![Admin dashboard with enrollment, attendance and students needing attention](docs/screenshots/admin-dashboard.jpg)](docs/screenshots/admin-dashboard.jpg) | [![Desktop sidebar with all 16 admin links and Logout](docs/screenshots/desktop-navigation.jpg)](docs/screenshots/desktop-navigation.jpg) | [![Department enrollment, risk levels, lifecycle stages and admissions funnel](docs/screenshots/analytics.jpg)](docs/screenshots/analytics.jpg) | [![Student dashboard with attendance, semester grades and pending fees](docs/screenshots/student-portal.jpg)](docs/screenshots/student-portal.jpg) |

### Mobile view

| Sign in | Admin dashboard | Navigation menu | Analytics and insights | Student portal |
| --- | --- | --- | --- | --- |
| [![Mobile sign-in form](docs/screenshots/mobile-login.jpg)](docs/screenshots/mobile-login.jpg) | [![Admin summary cards stacked on a phone](docs/screenshots/mobile-dashboard.jpg)](docs/screenshots/mobile-dashboard.jpg) | [![Expanded admin navigation menu](docs/screenshots/mobile-navigation.jpg)](docs/screenshots/mobile-navigation.jpg) | [![Mobile Analytics overview with enrollment, attendance and department chart](docs/screenshots/mobile-analytics.jpg)](docs/screenshots/mobile-analytics.jpg) | [![Mobile student dashboard showing GPA, fees and attendance](docs/screenshots/mobile-student.jpg)](docs/screenshots/mobile-student.jpg) |

## How academic indicators work

The [student intelligence service](backend/services/studentIntelligence.js) uses GPA and attendance to assign a risk level from Low to Critical. Attendance below 50% or a GPA below 4.0 triggers Critical risk.

The life cycle index weights attendance at 40% and GPA at 60% after scaling both to 100. High and Critical risk subtract 10 points. For example, 80% attendance and an 8.0 GPA give an index of 80.

Placement eligibility requires at least 75% attendance, a GPA of 6.5 or higher, Low or Medium risk, and a lifecycle stage of `ACADEMICS` or `GRADUATION_ELIGIBLE`.

## Run locally

Install Node.js 24.15 or later in the 24.x series, npm and Git. Start a local MongoDB server or prepare a separate MongoDB Atlas development database. The commands below use PowerShell.

### 1. Configure the backend

```powershell
git clone https://github.com/Kirtivardhans123/ISLCMS.git
Set-Location ISLCMS/backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Paste the generated value into `JWT_SECRET` in `backend/.env`. Keep this file private.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | The [example configuration](backend/.env.example) points to the local `slcms` database. For Atlas, use a connection string that includes the database name. |
| `JWT_SECRET` | Signs login tokens. Use a unique random value for each environment. Production requires at least 32 characters. |
| `PORT` | Keep the local default of `3000` so the Angular development proxy can reach Express. |

### 2. Create your first local administrator

For a new development database, confirm that `MONGO_URI` points to the intended database. Run the following once from `backend` in PowerShell 7. Choose a password of at least 12 characters and at most 72 UTF-8 bytes.

```powershell
$env:TEST_ADMIN_PASSWORD = Read-Host "Local admin password" -MaskInput
try { node seedAdminAccount.js } finally { Remove-Item Env:TEST_ADMIN_PASSWORD }
```

This [setup script](backend/seedAdminAccount.js) creates `admin@example.com` in your development database. It leaves an existing account unchanged. The local account does not grant access to the hosted portal.

### 3. Start both services

In the backend terminal, run `npm start`. Check [backend readiness](http://127.0.0.1:3000/healthz) for `{"ready":true}`.

In a second terminal, start from the repository root.

```powershell
Set-Location frontend/frontend-app
npm ci --include=dev
npm start
```

Open [localhost:4200](http://localhost:4200) and sign in with your local administrator account. To try the student portal, use **Student Accounts** to create a student account or link an existing student record.

## Build and test

Run these commands from the repository root after installing both sets of dependencies. The backend smoke test uses the compiled Angular files and runs without a database connection.

```powershell
npm --prefix frontend/frontend-app run build
npm --prefix frontend/frontend-app test -- --watch=false
node --test backend/server.test.js backend/faculty.test.js
```

## Architecture and deployment

The Angular 21 frontend uses Chart.js for analytics. During development, the [Angular proxy](frontend/frontend-app/proxy.conf.json) forwards `/api` requests to Express 5. In production, [Express](backend/server.js) serves the compiled Angular app and API on the same origin. Mongoose connects to MongoDB. The backend uses bcrypt for passwords and [JWT middleware](backend/middleware/authMiddleware.js) to verify sessions and roles.

| Source | Contents |
| --- | --- |
| [Frontend routes](frontend/frontend-app/src/app/app.routes.ts) | Login, admin, faculty and student navigation with role guards |
| [Pages](frontend/frontend-app/src/app/pages) and [services](frontend/frontend-app/src/app/services) | Angular views and API clients |
| [API routes](backend/routes) and [controllers](backend/controllers) | Request handling and business logic |
| [Models](backend/models) | MongoDB schemas |
| [Render Blueprint](render.yaml) | Build, startup, environment and health-check settings |

To deploy your own instance, connect the repository to Render as a Blueprint, supply `MONGO_URI` and allow the service's outbound IP ranges in Atlas. Render generates `JWT_SECRET`. Follow [DEPLOY.md](DEPLOY.md) for setup and verification.

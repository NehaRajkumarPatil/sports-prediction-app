# 🏆 Matchday – Sports Prediction Application

<p align="center">
  <strong>Predict. Compete. Celebrate.</strong><br/>
  A full-stack sports prediction platform powered by virtual credits.
</p>

<p align="center">
  <a href="https://sports-prediction-app-lilac.vercel.app">🌐 Live Application</a> •
  <a href="https://github.com/NehaRajkumarPatil/sports-prediction-app">💻 GitHub Repository</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Vite-Build%20Tool-646CFF?logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-REST%20API-000000?logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/TiDB-MySQL%20Compatible-4479A1?logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT-Authentication-black?logo=jsonwebtokens" />
</p>

---

## 📌 Project Overview

**Matchday** is a full-stack Sports Prediction Application designed to provide an interactive platform where users can explore sports, follow upcoming matches, predict match outcomes and compete using virtual credits.

The application features two main modules:

- 👤 **User Module:** Registration, authentication, dashboard, match exploration, predictions and prediction history.
- 🛡️ **Admin Module:** User management, sports and team management, match scheduling, result settlement and virtual-credit management.

The platform operates strictly as a **virtual-credit-based simulation**. Credits are non-redeemable and cannot be deposited, withdrawn or exchanged for real money. No real-money wagering or payment processing is supported.

## ✨ Key Features

### 👤 User Module

- 🔐 User registration and secure login.
- 🪪 User profile management.
- 📊 Personalized user dashboard.
- 🏏 Sports category browsing.
- 📅 Upcoming and completed match listings.
- 🏟️ Match details and team information.
- 🎯 Match predictions using virtual credits.
- 💰 Virtual-credit balance tracking.
- 📜 Prediction history.
- 🏆 Match scores and prediction results.

### 🛡️ Admin Module

- 🔑 Secure admin authentication.
- 📊 Admin dashboard and user statistics.
- 👥 User management.
- 💳 Virtual-credit allocation and adjustment.
- 🏅 Sports category management.
- 🏟️ Team management.
- 📅 Match creation and scheduling.
- 📝 Match status management.
- 🏆 Result declaration and prediction settlement.
- 📈 Prediction management and reports.

### ⚙️ Technical Highlights

- RESTful API architecture.
- JWT-based authentication and role-based authorization.
- Secure password hashing.
- MySQL-compatible relational database.
- Transaction-based virtual-credit operations.
- Input validation and centralized error handling.
- Database migrations and seed scripts.
- Responsive React interface.
- Cloud deployment and GitHub version control.

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | TiDB Cloud (MySQL-compatible) |
| Authentication | JWT, bcrypt |
| API Communication | Axios, REST APIs |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A["👤 User / Admin"] --> B["React + Vite Frontend"]
    B --> C["Axios / REST API"]
    C --> D["Node.js + Express Backend"]
    D --> E["JWT Authentication & Authorization"]
    D --> F["Business Logic / Services"]
    F --> G[("TiDB Cloud - MySQL")]
    G --> F
    F --> D
    D --> C
    C --> B
```

### 🔄 Application Workflow

1. Users register and authenticate through the application.
2. The frontend communicates with the backend using REST APIs.
3. The backend validates requests and authenticates users using JWT.
4. Users browse sports and upcoming matches.
5. Users submit predictions using available virtual credits.
6. The backend processes credit deductions and stores prediction records.
7. Admins manage users, sports, teams and matches.
8. Admins declare match results.
9. The settlement process updates prediction outcomes and virtual-credit payouts.

## 🗄️ Database Architecture

The application uses a relational database hosted on **TiDB Cloud**, which is MySQL-compatible.

### Core Database Tables

| Table | Description |
|---|---|
| `users` | User accounts, authentication and credit balances |
| `sports` | Sports categories |
| `teams` | Teams associated with sports |
| `matches` | Match schedules, status and scores |
| `predictions` | User predictions and outcomes |
| `results` | Match result records |
| `credit_transactions` | Virtual-credit transaction history |

📄 **Database Documentation:** [View ER Diagram](./docs/ER-DIAGRAM.md)

## 🔌 API Documentation

The backend provides REST APIs for authentication, user management, sports, teams, matches, predictions, results and administration.

Explore the API documentation:

- 🔐 [Authentication APIs](./docs/API-AUTH.md)
- 🏅 [Sports, Teams and Matches APIs](./docs/API-MANAGEMENT.md)
- 🎯 [Predictions and Settlement APIs](./docs/API-PREDICTIONS.md)
- 🛡️ [Admin APIs](./docs/API-ADMIN.md)

## 📁 Project Structure

```text
sports-prediction-app/
│
├── backend/
│   ├── database/
│   │   ├── migrations/
│   │   ├── schema.sql
│   │   └── seed.sql
│   ├── scripts/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── validators/
│   └── tests/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── routes/
│       └── services/
│
├── docs/
│   ├── API-AUTH.md
│   ├── API-MANAGEMENT.md
│   ├── API-PREDICTIONS.md
│   ├── API-ADMIN.md
│   └── ER-DIAGRAM.md
│
├── PROJECT_REPORT.md
├── TESTING.md
├── README.md
└── .gitignore
```

## 🚀 Getting Started

### 📋 Prerequisites

- Node.js 20 or newer.
- npm.
- MySQL 8.0.16 or newer, or a compatible TiDB Cloud database.
- Git.

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/NehaRajkumarPatil/sports-prediction-app.git
cd sports-prediction-app
```

### 2️⃣ Configure the Database

Create the application database:

```sql
CREATE DATABASE sports_prediction_app;
```

Apply the initial database schema:

```text
backend/database/schema.sql
```

For an existing database, apply only migrations that have not already been executed.

### 3️⃣ Configure the Backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Configure the required environment variables in `backend/.env`:

```env
DB_HOST=your_database_host
DB_PORT=4000
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=sports_prediction_app
JWT_SECRET=your_secure_random_secret
```

Configure the trusted database CA certificate according to the project's TLS settings.

**Security:** Never commit `.env` files, database passwords or JWT secrets to GitHub.

### 4️⃣ Start the Backend

```bash
npm run dev
```

### 5️⃣ Start the Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the application:

🌐 **http://localhost:5173**

Refer to the deployment documentation for complete environment and configuration instructions.

## 🧪 Testing

The project includes backend tests and frontend quality checks.

### Backend Tests

```bash
cd backend
npm test
```

### Frontend Linting

```bash
cd frontend
npm run lint
```

### Frontend Production Build

```bash
cd frontend
npm run build
```

Integration tests should use a dedicated test database and must never be run against the production database.

📄 Additional information: [Testing Documentation](./TESTING.md)

## ☁️ Deployment

The application is deployed using cloud services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| Database | TiDB Cloud |

### 🌐 Live Application

**User Application:**  
https://sports-prediction-app-lilac.vercel.app

**Admin Console:**  
https://sports-prediction-app-lilac.vercel.app/admin

**Backend Health Check:**  
https://sports-prediction-api-rs86.onrender.com/api/health

**GitHub Repository:**  
https://github.com/NehaRajkumarPatil/sports-prediction-app

## 🔒 Security and Responsible Usage

- Passwords are stored using secure hashing.
- Protected APIs require valid authentication.
- Role-based authorization restricts administrative operations.
- Database connections use TLS.
- Sensitive environment variables are excluded from version control.
- Virtual credits are simulation-only and non-redeemable.
- No deposits, withdrawals, payment processing or real-money wagering are supported.

## 🔮 Future Enhancements

- 📡 Integration with verified live sports data APIs.
- 📱 Further improvements to the mobile experience.
- 📊 Advanced analytics and interactive statistics.
- 🔔 Match reminders and prediction notifications.
- 🧠 Historical prediction performance insights.
- 📈 Enhanced administrative reporting.

## 👩‍💻 Developer

**Neha Rajkumar Patil**  
B.Tech – Computer Science and Engineering

- 💻 GitHub: [NehaRajkumarPatil](https://github.com/NehaRajkumarPatil)
- 🔗 LinkedIn: [Neha Rajkumar Patil]([https://linkedin.com/in/neha-rajkumar-patil](https://www.linkedin.com/in/neha-rajkumar-patil-746406305/))

---

<p align="center">
  ⭐ If you find this project interesting, consider giving the repository a star!
  <br/><br/>
  <strong>🏆 Matchday – Predict. Compete. Celebrate.</strong>
</p>

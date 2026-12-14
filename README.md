# 🏆 Matchday – Sports Prediction Application

\<p align="center">
&#x20; \<strong>Predict. Compete. Celebrate.\</strong>
&#x20; \<br/>
&#x20; A full-stack sports prediction platform powered by virtual credits.
\</p>

\<p align="center">
&#x20; \<a href="[https://sports-prediction-app-lilac.vercel.app](https://sports-prediction-app-lilac.vercel.app)">🌐 Live Application\</a> •
&#x20; \<a href="[https://github.com/NehaRajkumarPatil/sports-prediction-app](https://github.com/NehaRajkumarPatil/sports-prediction-app)">💻 GitHub Repository\</a>
\</p>

\<p align="center">
&#x20; ![React]\([https://img.shields.io/badge/React-2026-61DAFB?logo=react&logoColor=black](https://img.shields.io/badge/React-2026-61DAFB?logo=react\&logoColor=black))
&#x20; ![Vite]\([https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite&logoColor=white](https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite\&logoColor=white))
&#x20; ![Node.js]\([https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js\&logoColor=white))
&#x20; ![Express]\([https://img.shields.io/badge/Express.js-API-000000?logo=express&logoColor=white](https://img.shields.io/badge/Express.js-API-000000?logo=express\&logoColor=white))
&#x20; ![MySQL]\([https://img.shields.io/badge/MySQL-Compatible-4479A1?logo=mysql&logoColor=white](https://img.shields.io/badge/MySQL-Compatible-4479A1?logo=mysql\&logoColor=white))
&#x20; ![JWT]\([https://img.shields.io/badge/JWT-Authentication-black?logo=jsonwebtokens](https://img.shields.io/badge/JWT-Authentication-black?logo=jsonwebtokens))
\</p>

---

## 📌 Overview

**Matchday** is a full-stack Sports Prediction Application that allows users to explore sports, view upcoming matches, predict match outcomes and compete using virtual credits.

The platform includes a user dashboard and a comprehensive admin management system for managing users, sports, teams, matches, results and virtual credits.

The application operates strictly as a **virtual-credit-based simulation**. Credits are non-redeemable and cannot be deposited, withdrawn or exchanged for real money. No real-money wagering or payment processing is supported.

## ✨ Key Features

### 👤 User Module

- 🔐 User registration and secure login.
- 🪪 User profile management.
- 📊 Personalized user dashboard.
- 🏏 Browse sports categories.
- 📅 View upcoming and completed matches.
- 🏟️ Explore match details and team information.
- 🎯 Predict match outcomes using virtual credits.
- 💰 View virtual-credit balance.
- 📜 Track prediction history.
- 🏆 View match scores and prediction results.

### 🛡️ Admin Module

- 🔑 Secure admin authentication.
- 📊 Admin dashboard and user statistics.
- 👥 User management.
- 💳 Virtual-credit allocation and adjustment.
- 🏅 Sports category management.
- 🏟️ Team management.
- 📅 Match creation and scheduling.
- 📝 Match status management.
- 🏆 Result declaration and settlement.
- 📈 Prediction management and reports.

### ⚙️ Technical Features

- RESTful API architecture.
- JWT-based authentication and role-based authorization.
- Password hashing.
- MySQL-compatible database integration.
- Transaction-based virtual-credit operations.
- Input validation and centralized error handling.
- Database migrations and seed scripts.
- Responsive React interface.
- Frontend and backend deployment.

## 🧰 Technology Stack

| Layer             | Technologies                  |
| ----------------- | ----------------------------- |
| Frontend          | React.js, Vite, Tailwind CSS  |
| Backend           | Node.js, Express.js           |
| Database          | TiDB Cloud (MySQL-compatible) |
| Authentication    | JSON Web Tokens (JWT), bcrypt |
| API Communication | Axios, REST APIs              |
| Deployment        | Vercel, Render                |
| Version Control   | Git, GitHub                   |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[👤 User / Admin] --> B[React + Vite Frontend]
    B --> C[Axios / REST API]
    C --> D[Node.js + Express Backend]
    D --> E[JWT Authentication]
    D --> F[Business Logic / Services]
    F --> G[(TiDB Cloud - MySQL)]
    G --> F
    F --> D
    D --> C
    C --> B
```

### 🔄 Application Workflow

1. Users register and log in to the platform.
2. The frontend communicates with the backend through REST APIs.
3. The backend authenticates requests using JWT.
4. Users explore matches and submit predictions using virtual credits.
5. The backend processes prediction transactions and updates credit balances.
6. Admins manage sports, teams, matches and users.
7. Admins declare match results.
8. The settlement process updates prediction outcomes and virtual-credit payouts.

## 🗄️ Database Architecture

The application uses a MySQL-compatible relational database hosted on TiDB Cloud.

Core database tables:

| Table                 | Purpose                                           |
| --------------------- | ------------------------------------------------- |
| `users`               | User accounts, authentication and credit balances |
| `sports`              | Sports categories                                 |
| `teams`               | Teams associated with sports                      |
| `matches`             | Match schedules, status and scores                |
| `predictions`         | User predictions and outcomes                     |
| `results`             | Match result records                              |
| `credit_transactions` | Virtual-credit transaction history                |

Database schema and ER diagram:

📄 See [`docs/ER-DIAGRAM.md`](./docs/ER-DIAGRAM.md).

## 🔌 API Documentation

The backend exposes REST APIs for authentication, user management, sports, teams, matches, predictions, results and administration.

Detailed API references:

- 🔐 [Authentication APIs](./docs/API-AUTH.md)
- 🏅 [Sports, Teams and Matches APIs](./docs/API-MANAGEMENT.md)
- 🎯 [Predictions and Settlement APIs](./docs/API-PREDICTIONS.md)
- 🛡️ [Admin APIs](./docs/API-ADMIN.md)

## 📁 Project Structure

```text
SportsPredictionApp/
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
└── README.md
```

## 🚀 Getting Started

### Prerequisites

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

Create the application database and import the schema.

```sql
CREATE DATABASE sports_prediction_app;
```

Apply the schema from:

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

Configure the required database and authentication environment variables in `.env`.

```env
DB_HOST=your_database_host
DB_PORT=4000
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_NAME=sports_prediction_app
JWT_SECRET=your_secure_random_secret
```

Configure the trusted database CA certificate using the project's TLS settings.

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

🌐 `http://localhost:5173`

Refer to the deployment and setup documentation for complete configuration instructions.

## 🧪 Testing

The project includes backend tests and frontend quality checks.

**Backend tests**

```bash
cd backend
npm test
```

**Frontend linting**

```bash
cd frontend
npm run lint
```

**Frontend production build**

```bash
cd frontend
npm run build
```

Integration tests should use a dedicated test database, never the production database.

## ☁️ Deployment

The application is deployed using:

| Component   | Platform   |
| ----------- | ---------- |
| Frontend    | Vercel     |
| Backend API | Render     |
| Database    | TiDB Cloud |

🌐 **Live Application:**
[https://sports-prediction-app-lilac.vercel.app](https://sports-prediction-app-lilac.vercel.app)

🛡️ **Admin Console:**
[https://sports-prediction-app-lilac.vercel.app/admin](https://sports-prediction-app-lilac.vercel.app/admin)

💻 **Source Code:**
[https://github.com/NehaRajkumarPatil/sports-prediction-app](https://github.com/NehaRajkumarPatil/sports-prediction-app)

## 🔒 Security and Responsible Usage

- Passwords are stored using secure hashing.
- Protected APIs require valid authentication.
- Role-based authorization restricts administrative operations.
- Database connections use TLS.
- Sensitive environment variables are not committed to GitHub.
- Virtual credits are simulation-only and non-redeemable.
- No deposits, withdrawals, payment processing or real-money wagering are supported.

## 🔮 Future Enhancements

- 📡 Integration with verified live sports data APIs.
- 📱 Enhanced mobile experience.
- 📊 Advanced analytics and interactive statistics.
- 🔔 Match reminders and prediction notifications.
- 🧠 Historical prediction performance insights.
- 📈 More detailed admin reporting.

## 👩‍💻 Developer

**Neha Rajkumar Patil**

B.Tech – Computer Science and Engineering

- 💻 GitHub: [NehaRajkumarPatil](https://github.com/NehaRajkumarPatil)
- 🔗 LinkedIn: [Neha Rajkumar Patil](https://linkedin.com/in/neha-rajkumar-patil)

---

\<p align="center">   ⭐ If you find this project interesting, consider giving the repository a star!   \<br/>\<br/>   \<strong>🏆 Matchday – Predict. Compete. Celebrate.\</strong> \</p>

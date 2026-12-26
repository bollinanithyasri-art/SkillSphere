# 🎓 SkillSphere – Online Learning Platform

**SkillSphere** is a full-stack online learning platform designed to connect students, instructors, and administrators in one place. It provides a platform where students can enroll in courses, access lessons, track their learning progress, and download learning resources.

The application includes role-based authentication and dedicated dashboards for Students, Instructors, and Admins.

🌐 **Live Application:** https://skill-sphere-nu-blush.vercel.app/login

---

## 🚀 Features

### 👨‍🎓 Student
- Student registration and login.
- Browse available courses.
- Enroll in courses.
- Access course lessons.
- Track learning progress.
- View and download learning resources.
- Manage profile information.

### 👨‍🏫 Instructor
- Secure instructor login.
- Instructor dashboard.
- Create and manage courses.
- Add and manage lessons.
- Upload course resources.
- Monitor student enrollments and progress.

### 👨‍💼 Admin
- Secure admin login.
- Admin dashboard.
- Manage users and roles.
- Monitor courses and enrollments.
- Manage platform activities.

### 🔐 Security
- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based authorization.
- Protected API routes.
- Environment variables for sensitive credentials.

---

## 🛠️ Technologies Used

| Frontend | Backend | Database | Tools |
|---|---|---|---|
| React.js | Node.js | MongoDB Atlas | VS Code |
| HTML | Express.js | Mongoose | Git |
| CSS | REST API | | GitHub |
| JavaScript | JWT | | Postman |
| Vite | bcryptjs | | Vercel |

---

## 📂 Project Structure

```text
SkillSphere/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
├── config/
├── middleware/
├── models/
├── routes/
├── scripts/
├── uploads/
├── utils/
│
├── .env
├── .gitignore
├── package.json
├── render.yaml
├── server.js
└── README.md
```

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/bollinanithyasri-art/SkillSphere.git
```

### 2. Navigate to the Project

```bash
cd SkillSphere
```

### 3. Install Backend Dependencies

```bash
npm install
```

### 4. Install Frontend Dependencies

```bash
cd client
npm install
```

### 5. Configure Environment Variables

Create a `.env` file in the root directory.

```env
PORT=3000
JWT_SECRET=your_secure_random_secret
MONGODB_URI=your_mongodb_atlas_connection_string
CLIENT_URL=http://localhost:5173
```

Replace the placeholder values with your own credentials.

**Important:** Never upload your `.env` file or database credentials to GitHub.

### 6. Start the Backend

Open a terminal in the root project directory:

```bash
npm start
```

Backend runs at:

`http://localhost:3000`

### 7. Start the Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Frontend runs at:

`http://localhost:5173`

---

## 🗄️ Database

SkillSphere uses **MongoDB Atlas** as its cloud database.

Mongoose is used to interact with MongoDB and manage application data.

The database stores:
- User information
- Course details
- Enrollments
- Lessons
- Learning progress
- Course resources

---

## 🔗 Deployment

- **Frontend:** Vercel
- **Backend:** Node.js and Express.js
- **Database:** MongoDB Atlas
- **Source Code:** GitHub

### Live Project

👉 https://skill-sphere-nu-blush.vercel.app/login

---

## 🎯 Project Objective

The main objective of SkillSphere is to develop an online learning platform that simplifies the learning process by connecting students and instructors through technology.

It provides an organized learning environment with course management, secure authentication, lesson access, and progress tracking.

---

## 👥 Development Team

**Learning Group – 2**

**Project Name:** SkillSphere – Online Learning Platform

**Department:** Computer Science and Engineering (AIDE)

**Institution:** Aurora Deemed To Be University
---

## ❤️ Acknowledgement

This project helped me improve my knowledge of full-stack web development, REST APIs, database management, authentication, authorization, and deployment.

**Built with dedication, continuous learning, and hard work.**

⭐ If you find this project interesting, consider giving this repository a star!

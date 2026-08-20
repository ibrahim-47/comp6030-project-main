# ActiveCore — Gym Management System

A full-stack web application for managing gym memberships, class bookings, and coach scheduling. Built for COMP6030.

---

## Project Structure

```
comp6030-project/
├── front_end/          # React frontend (Vite)
└── gym-app-backend/    # Node.js/Express REST API
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, React Router v7, Vite |
| Backend | Node.js, Express 5 |
| Database | MySQL (hosted on `dragon.kent.ac.uk`) |
| Auth | JWT, bcrypt |

---

## Features

- Member registration and login with JWT authentication
- Browse and filter class timetable by time, type, duration, and instructor
- Book classes with a confirmation modal; join waitlist when full
- Cancel bookings or leave the waitlist
- Rate past classes with a 1–5 star rating
- View and manage membership plans
- Browse gym facilities
- Coach portal: create, view, and manage classes
- Role-based access control (member vs. coach)

---

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm
- Access to the University MySQL database (`dragon.kent.ac.uk`)

---

### Backend

1. Navigate to the backend directory:
   ```bash
   cd gym-app-backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in `gym-app-backend/`:
   ```
   DB_PASSWORD=your_database_password
   JWT_SECRET=your_jwt_secret
   ```

4. Start the server:
   ```bash
   node index.js
   ```

   The API will run on `http://localhost:3001`.

---

### Frontend

1. Navigate to the frontend directory:
   ```bash
   cd front_end
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:5173`.

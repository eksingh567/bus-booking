<div align="center">
  <h1>🚍 Bus Ticket Booking System</h1>
  <p><strong>A secure, role-based Bus Ticket Booking System built with Node.js, Express, and MySQL.</strong></p>

  [![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
  [![Express.js](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com/)
  [![MySQL](https://img.shields.io/badge/MySQL-00000F?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
  [![Vanilla JS](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
</div>

---

## 🌟 Overview
A rigorous and secure mini-project demonstrating a functionally complete bus ticket system built on an Express.js backend and MySQL relational database. It features Admin, Operator, and Passenger roles for full fleet management.

## 🚀 Deployment (Render)

This repository includes a `render.yaml` file for automated deployment as a Node.js Web Service on [Render](https://render.com).

**Live Link:** [https://bus-booking.onrender.com](https://bus-booking.onrender.com) *(Update this with your actual Render URL after deploying)*

> **Note on Database:** Render natively provides PostgreSQL, but this app is built with MySQL. To deploy successfully on Render:
> 1. Create a free MySQL database on a provider like [Aiven](https://aiven.io/mysql).
> 2. Add your database credentials (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`) to your Render Web Service Environment Variables.

## 🚀 How to Run This Project

### 1. Prerequisites
- **Node.js**: v14.x or higher
- **MySQL Server**: Running locally or remotely

### 2. Database Configuration
Ensure MySQL is running, then copy the environment wrapper and set your credentials:
```bash
cp .env.example .env
```
Inside your `.env` file, configure your settings:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD="yourpassword"
DB_NAME=bus_booking
```

### 3. Initialize the Database
You can initialize the database using the provided automated script:
```bash
node run_schema.js
```
*(This triggers `schema.sql` automatically, creating the schemas and seeding the initial data.)*

### 4. Install Dependencies
Install all required Node.js libraries:
```bash
npm install
```

### 5. Start the Server
Run the Express application:
```bash
npm start
```
The server will boot up with a message: `Secure Server running on http://localhost:5000`.

### 6. Usage & Seeding
Open your browser and navigate to the live interface: **http://localhost:5000**

**Testing Credentials:**
- **Admin**: `admin@bus.com` (pw: `password123`)
- **Operator**: `redbus@busflow.com` (pw: `password123`)
- **Passenger**: `priya@example.com` (pw: `password123`)

---

## 📚 Database Normalization Analysis
The underlying MySQL database adheres comprehensively to standard normalization rules up to the Fifth Normal Form (5NF).
- **1NF**: Discrete values and strict `ENUM` roles.
- **2NF**: Single-column auto-incremented surrogate keys eliminate partial dependencies.
- **3NF**: Controlled denormalization implemented for `available_seats` to optimize read speed.
- **4NF**: `bookings` schema acts as a formal junction perfectly compartmentalizing many-to-many relationships.
- **5NF**: Securely conforms natively by relying on core binary relationships.

## 🔒 Database Transactions & Concurrency Controls
Fortified against race conditions and concurrent load (e.g., flash sales):
- **Explicit Transactions**: `BEGIN TRANSACTION` and `COMMIT/ROLLBACK` blocks.
- **Pessimistic Row-Level Locking**: `SELECT ... FOR UPDATE` eliminates "Double Booking" vulnerabilities.
- **Strict ISOLATION Levels**: `SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED`.

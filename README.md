# Bus Ticket Booking System (DBMS Project)

A rigorous and secure mini-project demonstrating a functionally complete bus ticket system built on an Express.js backend and MySQL relational database.

- **Backend:** Node.js + Express
- **Database:** MySQL
- **Frontend:** HTML + CSS + JavaScript (Vanilla)
- **Port:** `5000`

---

## 🚀 How to Run This Project

### 1. Prerequisites
- **Node.js**: v14.x or higher
- **MySQL Server**: Running locally or remotely

### 2. Database Configuration
Ensure MySQL is running, then copy the environment wrapper and set your credentials:
```bash
cp .env.example .env
```
Inside your `.env` file, configure your settings. For example:
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD="yourpassword"
DB_NAME=bus_booking
```

### 3. Initialize the Database
You don't need to manually paste SQL into an editor. You can initialize the database using the provided automated script:
```bash
node run_schema.js
```
*(This triggers `schema.sql` automatically, creating the schemas and seeding the initial data.)*

### 4. Install Dependencies
Install all required Node.js libraries (`express`, `mysql2`, `bcrypt`, `jsonwebtoken`, `cors`, etc.):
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
Open your browser and navigate to the live interface:
**http://localhost:5000**

**Testing Credentials:**
After running the initial setup, you can log in with:
- **Admin**: `admin@bus.com` (pw: `password123`)
- **Operator**: `redbus@busflow.com` (pw: `password123`)
- **Passenger**: `priya@example.com` (pw: `password123`)

*(Optional) If you want to wipe the db and establish a specific test state, you can re-run `node run_schema.js`.*

---

## 📚 Database Normalization Analysis

The underlying MySQL database (`schema.sql`) adheres comprehensively to standard normalization rules up to the Fifth Normal Form (5NF) to ensure data integrity and minimize anomalies.

### 1NF (First Normal Form) 
**Rule:** Each attribute (column) must contain atomic (indivisible) values, and there shouldn't be repeating groups.
**Implementation:** 
- Every column in the tables (`users`, `buses`, `bookings`) stores discrete values. 
- Rather than storing comma-separated booking histories inside the `users` table, a dedicated `bookings` entity was created.
- The `role` column strictly implements a categorical `ENUM('ADMIN', 'OPERATOR', 'PASSENGER')` ensuring data remains atomic and unambiguous.

### 2NF (Second Normal Form)
**Rule:** It must be in 1NF, and all non-key attributes must be fully functionally dependent on the entire Primary Key.
**Implementation:**
- Partial dependencies characterize composite primary keys (keys made of two or more combined columns). Because the architecture uses single-column auto-incremented surrogate keys (`user_id`, `bus_id`, `booking_id`) exclusively, no partial dependency is structurally possible.

### 3NF (Third Normal Form)
**Rule:** It must be in 2NF, and there should be no transitive dependencies (a non-key column depending on another non-key column).
**Implementation:**
- In the `users` table, `name`, `password`, and `email` strictly trace back to `user_id`.
- *Exception/Controlled Denormalization:* The `buses` table stores `available_seats`. In a strictly purist 3NF perspective, this is a derived attribute, as it could be computed via `seats - SUM(seats_booked from bookings)`. It is purposely denormalized here to alleviate constant `SUM()` table joins, drastically optimizing real-time read speed at scale.

### 4NF (Fourth Normal Form)
**Rule:** It must be in 3NF, and must not contain multiple independent multi-valued dependencies.
**Implementation:**
- A passenger might have many bookings, and an operator might have many buses—these are independent dimensions. The `bookings` schema acts as a formal junction intersection, perfectly compartmentalizing the many-to-many relationship securely without creating row duplication scenarios on either side.

### 5NF (Fifth Normal Form / PJNF)
**Rule:** It must be in 4NF, and cannot be decomposed further without losing information (all join dependencies are implied by candidate keys).
**Implementation:**
- 5NF vulnerability normally exposes itself during complex ternary (3-way) intersections where splitting a large table creates fake "phantom" relationships during recreation. As the schema relies safely on core binary relationships (Operators own Buses; Passengers place Bookings), it securely conforms to 5NF natively by design.

---

## 🔒 Database Transactions & Concurrency Controls

To heavily fortify the system against race conditions and concurrent load (e.g., flash sales, holiday bookings), the codebase implements rigorous **ACID** standards spanning the entire backend:

### 1. Explicit Transactions
Every single state-modifying endpoint (`/register`, `/admin/add-operator`, `/operator/add-bus`, `/book`, `/cancel-booking`) executes within explicit `BEGIN TRANSACTION` and `COMMIT/ROLLBACK` blocks. This ensures pure atomic operations—if any step fails, the entire block is cleanly rolled back without leaving floating orphaned records.

### 2. Pessimistic Row-Level Locking (`FOR UPDATE`)
The critical `/book` route uses active connection pooling combined with `SELECT ... FOR UPDATE`. This locks the specific bus row while validating seating math, physically queuing up simultaneous server threads and completely eliminating "Double Booking" vulnerabilities.

### 3. Strict ISOLATION Levels
For operations requiring bulletproof consistency, the server explicitly sets `SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED`. This ensures that concurrent reads during heavy traffic do not read dirty, mid-transaction data and eliminates complex phantom read vectors during checkout flows.

const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const pool = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-busflow'; // In production, use a strong random key

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Serve landing page at root
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const roleToPage = {
  ADMIN: '/admin.html',
  OPERATOR: '/operator.html',
  PASSENGER: '/passenger.html'
};

// ── Auth Middleware ──────────────────────────────────────────
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

const authorizeRole = (roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: insufficient permissions' });
    }
    next();
  };
};

// ── Public Routes ────────────────────────────────────────────

/**
 * POST /register
 * Creates a new PASSENGER account securely.
 */
app.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'name, email and password are required' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.execute('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();
    const hashedPassword = await bcrypt.hash(password, 10);
    const query = `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'PASSENGER')`;
    const [result] = await connection.execute(query, [name, email, hashedPassword]);
    await connection.commit();

    return res.status(201).json({
      message: 'Passenger account created successfully',
      userId: result.insertId
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email already registered' });
    }
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Server error during registration' });
  } finally {
    connection.release();
  }
});

/**
 * POST /login
 * Logs in user, verifies password, and generates JWT.
 */
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  try {
    const query = 'SELECT user_id, name, email, password, role FROM users WHERE email = ?';
    const [rows] = await pool.execute(query, [email]);

    if (!rows.length) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const dbUser = rows[0];
    
    // Check password
    let isMatch = false;
    if (dbUser.password.startsWith('$2b$') || dbUser.password.startsWith('$2a$') || dbUser.password.startsWith('$2y$')) {
      // It's a bcrypt hash
      isMatch = await bcrypt.compare(password, dbUser.password);
    } else {
      // Fallback for plain text (temporary, should be migrated)
      isMatch = (password === dbUser.password);
    }

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate token without exposing password
    const tokenUser = {
      user_id: dbUser.user_id,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role
    };

    const token = jwt.sign(tokenUser, JWT_SECRET, { expiresIn: '24h' });

    return res.json({
      message: 'Login successful',
      user: tokenUser,
      token,
      redirectTo: roleToPage[dbUser.role]
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
});

/**
 * GET /buses
 * Publicly viewable buses with seats available.
 */
app.get('/buses', async (_req, res) => {
  try {
    const query = `
      SELECT b.bus_id, b.bus_name, b.seats, b.available_seats, b.price,
             u.name AS operator_name
      FROM buses b
      JOIN users u ON b.operator_id = u.user_id
      WHERE b.available_seats > 0
      ORDER BY b.bus_id DESC
    `;
    const [rows] = await pool.execute(query);
    return res.json(rows);
  } catch (error) {
    console.error('Buses error:', error);
    return res.status(500).json({ message: 'Server error while fetching buses' });
  }
});


// ── Protected Routes (Admin) ─────────────────────────────────

/**
 * POST /admin/add-operator
 */
app.post('/admin/add-operator', authenticateToken, authorizeRole(['ADMIN']), async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'name, email and password are required' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.execute('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();
    const hashedPassword = await bcrypt.hash(password, 10);
    const insertQuery = `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'OPERATOR')`;
    const [result] = await connection.execute(insertQuery, [name, email, hashedPassword]);
    await connection.commit();

    return res.status(201).json({ message: 'Operator created successfully', operatorId: result.insertId });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Operator email already exists' });
    }
    console.error('Add operator error:', error);
    return res.status(500).json({ message: 'Server error while adding operator' });
  } finally {
    connection.release();
  }
});

/**
 * GET /admin/buses
 */
app.get('/admin/buses', authenticateToken, authorizeRole(['ADMIN']), async (_req, res) => {
  try {
    const query = `
      SELECT b.bus_id, b.bus_name, b.seats, b.available_seats, b.price,
             u.user_id AS operator_id, u.name AS operator_name, u.email AS operator_email
      FROM buses b
      JOIN users u ON b.operator_id = u.user_id
      ORDER BY b.bus_id DESC
    `;
    const [rows] = await pool.execute(query);
    return res.json(rows);
  } catch (error) {
    console.error('Admin buses error:', error);
    return res.status(500).json({ message: 'Server error while fetching buses' });
  }
});

/**
 * GET /admin/users
 */
app.get('/admin/users', authenticateToken, authorizeRole(['ADMIN']), async (_req, res) => {
  try {
    // SECURITY FIX: explicitly exclude password column
    const [rows] = await pool.execute('SELECT user_id, name, email, role FROM users ORDER BY user_id DESC');
    return res.json(rows);
  } catch (error) {
    console.error('Admin users error:', error);
    return res.status(500).json({ message: 'Server error while fetching users' });
  }
});


// ── Protected Routes (Operator) ──────────────────────────────

/**
 * POST /operator/add-bus
 */
app.post('/operator/add-bus', authenticateToken, authorizeRole(['OPERATOR']), async (req, res) => {
  const { bus_name, seats, price } = req.body;
  const operatorId = req.user.user_id; // Securely use token ID

  if (!bus_name || !seats || !price) {
    return res.status(400).json({ message: 'bus_name, seats and price are required' });
  }

  if (Number(seats) <= 0 || Number(price) <= 0) {
    return res.status(400).json({ message: 'seats and price must be positive numbers' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.execute('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();
    const query = `
      INSERT INTO buses (bus_name, operator_id, seats, available_seats, price)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await connection.execute(query, [bus_name, operatorId, Number(seats), Number(seats), Number(price)]);
    await connection.commit();

    return res.status(201).json({ message: 'Bus added successfully', busId: result.insertId });
  } catch (error) {
    await connection.rollback();
    console.error('Add bus error:', error);
    return res.status(500).json({ message: 'Server error while adding bus' });
  } finally {
    connection.release();
  }
});

/**
 * GET /operator/bookings
 */
app.get('/operator/bookings', authenticateToken, authorizeRole(['OPERATOR']), async (req, res) => {
  const operatorId = req.user.user_id;

  try {
    const query = `
      SELECT
        b.bus_id,
        b.bus_name,
        b.seats AS total_seats,
        COALESCE(SUM(bo.seats_booked), 0) AS seats_booked,
        b.available_seats,
        p.name AS passenger_name,
        p.email AS passenger_email,
        bo.booking_date
      FROM buses b
      LEFT JOIN bookings bo ON b.bus_id = bo.bus_id
      LEFT JOIN users p ON bo.passenger_id = p.user_id
      WHERE b.operator_id = ?
      GROUP BY b.bus_id, bo.booking_id, p.name, p.email, bo.booking_date
      ORDER BY b.bus_id DESC, bo.booking_date DESC
    `;

    const [rows] = await pool.execute(query, [operatorId]);
    return res.json(rows);
  } catch (error) {
    console.error('Operator bookings error:', error);
    return res.status(500).json({ message: 'Server error while fetching operator bookings' });
  }
});

/**
 * GET /operator/buses
 */
app.get('/operator/buses', authenticateToken, authorizeRole(['OPERATOR']), async (req, res) => {
  const operatorId = req.user.user_id;

  try {
    const query = 'SELECT bus_id, bus_name, seats, available_seats, price FROM buses WHERE operator_id = ? ORDER BY bus_id DESC';
    const [rows] = await pool.execute(query, [operatorId]);
    return res.json(rows);
  } catch (error) {
    console.error('Operator buses error:', error);
    return res.status(500).json({ message: 'Server error while fetching operator buses' });
  }
});


// ── Protected Routes (Passenger) ─────────────────────────────

/**
 * POST /book
 */
app.post('/book', authenticateToken, authorizeRole(['PASSENGER']), async (req, res) => {
  const { busId, seats_booked } = req.body;
  const passengerId = req.user.user_id; // Securely use token ID

  if (!busId || !seats_booked) {
    return res.status(400).json({ message: 'busId and seats_booked are required' });
  }

  const seatsRequested = Number(seats_booked);
  if (seatsRequested <= 0) {
    return res.status(400).json({ message: 'seats_booked must be a positive number' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.execute('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();

    const [busRows] = await connection.execute('SELECT bus_id, available_seats FROM buses WHERE bus_id = ? FOR UPDATE', [busId]);
    if (!busRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Bus not found' });
    }

    const bus = busRows[0];
    if (bus.available_seats < seatsRequested) {
      await connection.rollback();
      return res.status(400).json({
        message: `Overbooking prevented: only ${bus.available_seats} seats available`
      });
    }

    const bookingQuery = 'INSERT INTO bookings (passenger_id, bus_id, seats_booked) VALUES (?, ?, ?)';
    const [bookingResult] = await connection.execute(bookingQuery, [passengerId, busId, seatsRequested]);

    const updateSeatsQuery = 'UPDATE buses SET available_seats = available_seats - ? WHERE bus_id = ?';
    await connection.execute(updateSeatsQuery, [seatsRequested, busId]);

    await connection.commit();
    return res.status(201).json({ message: 'Booking successful', bookingId: bookingResult.insertId });
  } catch (error) {
    await connection.rollback();
    console.error('Book error:', error);
    return res.status(500).json({ message: 'Server error during booking' });
  } finally {
    connection.release();
  }
});

/**
 * POST /cancel-booking
 */
app.post('/cancel-booking', authenticateToken, authorizeRole(['PASSENGER']), async (req, res) => {
  const { bookingId } = req.body;
  const passengerId = req.user.user_id; // Securely use token ID

  if (!bookingId) {
    return res.status(400).json({ message: 'bookingId is required' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.execute('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await connection.beginTransaction();

    const [bookingRows] = await connection.execute(
      'SELECT booking_id, bus_id, seats_booked FROM bookings WHERE booking_id = ? AND passenger_id = ? FOR UPDATE',
      [bookingId, passengerId]
    );

    if (!bookingRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Booking not found for your account' });
    }

    const booking = bookingRows[0];

    await connection.execute('DELETE FROM bookings WHERE booking_id = ?', [bookingId]);
    await connection.execute('UPDATE buses SET available_seats = available_seats + ? WHERE bus_id = ?', [booking.seats_booked, booking.bus_id]);

    await connection.commit();
    return res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    await connection.rollback();
    console.error('Cancel booking error:', error);
    return res.status(500).json({ message: 'Server error during cancellation' });
  } finally {
    connection.release();
  }
});

/**
 * GET /passenger/bookings
 */
app.get('/passenger/bookings', authenticateToken, authorizeRole(['PASSENGER']), async (req, res) => {
  const passengerId = req.user.user_id;

  try {
    const query = `
      SELECT bo.booking_id, bo.bus_id, b.bus_name, bo.seats_booked, b.price,
             (bo.seats_booked * b.price) AS total_cost, bo.booking_date
      FROM bookings bo
      JOIN buses b ON bo.bus_id = b.bus_id
      WHERE bo.passenger_id = ?
      ORDER BY bo.booking_date DESC
    `;
    const [rows] = await pool.execute(query, [passengerId]);
    return res.json(rows);
  } catch (error) {
    console.error('Passenger bookings error:', error);
    return res.status(500).json({ message: 'Server error while fetching booking history' });
  }
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', message: 'Bus Booking System is secure & running' });
});

app.listen(PORT, () => {
  console.log(`Secure Server running on http://localhost:${PORT}`);
});

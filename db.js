const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'root',
  user: process.env.DB_USER || 'Bhatia',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bus_booking',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

module.exports = pool;

const fs = require('fs');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function runSchema() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'Bhatia',
    database: process.env.DB_NAME || 'bus_booking',
    multipleStatements: true
  });

  try {
    const schemaSql = fs.readFileSync('schema.sql', 'utf8');
    await pool.query(schemaSql);
    console.log('schema.sql executed successfully!');
  } catch (err) {
    console.error('Error executing schema.sql:', err);
  } finally {
    pool.end();
  }
}

runSchema();

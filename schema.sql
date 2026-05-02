-- Create database
CREATE DATABASE IF NOT EXISTS bus_booking;
USE bus_booking;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL,
  role ENUM('ADMIN', 'OPERATOR', 'PASSENGER') NOT NULL
);

-- Buses table
CREATE TABLE IF NOT EXISTS buses (
  bus_id INT AUTO_INCREMENT PRIMARY KEY,
  bus_name VARCHAR(100) NOT NULL,
  operator_id INT NOT NULL,
  seats INT NOT NULL,
  available_seats INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (operator_id) REFERENCES users(user_id)
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  booking_id INT AUTO_INCREMENT PRIMARY KEY,
  passenger_id INT NOT NULL,
  bus_id INT NOT NULL,
  seats_booked INT NOT NULL,
  booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (passenger_id) REFERENCES users(user_id),
  FOREIGN KEY (bus_id) REFERENCES buses(bus_id)
);

-- Disable FK checks to clear tables cleanly if re-running
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE bookings;
TRUNCATE TABLE buses;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- Seed Accounts with password 'password123'
INSERT INTO users (user_id, name, email, password, role) VALUES 
(1, 'System Admin', 'admin@bus.com', '$2b$10$H1.NxtDWltagZKPBVhzTjectQQE0N.aNEprI2.1/w5Gu4J560TDn2', 'ADMIN'),
(2, 'RedBus Services', 'redbus@busflow.com', '$2b$10$H1.NxtDWltagZKPBVhzTjectQQE0N.aNEprI2.1/w5Gu4J560TDn2', 'OPERATOR'),
(3, 'Priya Sharma', 'priya@example.com', '$2b$10$H1.NxtDWltagZKPBVhzTjectQQE0N.aNEprI2.1/w5Gu4J560TDn2', 'PASSENGER');

-- Seed Buses
INSERT INTO buses (bus_id, bus_name, operator_id, seats, available_seats, price) VALUES 
(1, 'Delhi to Manali AC Sleeper', 2, 40, 37, 1200.00),
(2, 'Mumbai to Pune Express', 2, 45, 45, 800.00),
(3, 'Bangalore to Goa Volvo', 2, 30, 30, 2500.00);

-- Seed Bookings
INSERT INTO bookings (booking_id, passenger_id, bus_id, seats_booked) VALUES 
(1, 3, 1, 3);

-- Example prepared-statement style parameterized queries (Node mysql2 placeholders):
-- INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'PASSENGER');
-- SELECT user_id, name, email, role FROM users WHERE email = ? AND password = ?;
-- INSERT INTO buses (bus_name, operator_id, seats, available_seats, price) VALUES (?, ?, ?, ?, ?);
-- SELECT bus_id, available_seats FROM buses WHERE bus_id = ? FOR UPDATE;
-- INSERT INTO bookings (passenger_id, bus_id, seats_booked) VALUES (?, ?, ?);
-- UPDATE buses SET available_seats = available_seats - ? WHERE bus_id = ?;
-- UPDATE buses SET available_seats = available_seats + ? WHERE bus_id = ?;

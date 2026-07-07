require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Database connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
db.getConnection((err, connection) => {
  if (err) {
    console.log('Database connection failed:', err.message);
    return;
  }
  console.log('Connected to afya_shule database!');
  connection.release();
});

// Export db globally
global.db = db;

// Routes — AFTER global.db is set
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

const studentRoutes = require('./routes/students');
app.use('/api/students', studentRoutes);

const visitRoutes = require('./routes/visits');
app.use('/api/visits', visitRoutes);

const allergyRoutes = require('./routes/allergies');
app.use('/api/allergies', allergyRoutes);

const prescriptionRoutes = require('./routes/prescriptions');
app.use('/api/prescriptions', prescriptionRoutes);

const smsRoutes = require('./routes/SMS');
app.use('/api/sms', smsRoutes);

const userRoutes = require('./routes/users');
app.use('/api/users', userRoutes);

const auditsRoutes = require('./routes/audits');
app.use('/api/audits', auditsRoutes);

app.use('/api/drugs', require('./routes/drugs'));


// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Afya Shule server is running!' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
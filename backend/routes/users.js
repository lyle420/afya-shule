const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// REGISTER A NEW USER
// Called when admin creates a new account for a nurse, doctor or parent
router.post('/', (req, res) => {

  const { name, email, password, role, phone, shift, specialisation } = req.body;

  // Check required fields
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'name, email, password and role are required' });
  }

  // Check role is valid
  const validRoles = ['Nurse', 'Administrator', 'Doctor', 'Parent'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ message: 'Role must be Nurse, Administrator, Doctor or Parent' });
  }

  // Generate unique user ID
  const userID = uuidv4();

  // Save to user table first
  const userQuery = `INSERT INTO user (userID, name, email, password, role) VALUES (?, ?, ?, ?, ?)`;

  global.db.query(userQuery, [userID, name, email, password, role], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'A user with this email already exists' });
      }
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    // Now save to role-specific table
    const roleID = uuidv4();

    let roleQuery = '';
    let roleValues = [];

    if (role === 'Nurse') {
      roleQuery = `INSERT INTO nurse (nurseID, userID, shift) VALUES (?, ?, ?)`;
      roleValues = [roleID, userID, shift || 'Morning'];
    } else if (role === 'Administrator') {
      roleQuery = `INSERT INTO administrator (adminID, userID, accessLevel) VALUES (?, ?, ?)`;
      roleValues = [roleID, userID, 1];
    } else if (role === 'Doctor') {
      roleQuery = `INSERT INTO doctor (doctorID, userID, specialisation, available) VALUES (?, ?, ?, ?)`;
      roleValues = [roleID, userID, specialisation || 'General Practice', true];
    } else if (role === 'Parent') {
      roleQuery = `INSERT INTO parent (parentID, userID, phone) VALUES (?, ?, ?)`;
      roleValues = [roleID, userID, phone || ''];
    }

    global.db.query(roleQuery, roleValues, (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'User created but role assignment failed', error: err.message });
      }

      res.status(201).json({
        message: `${role} registered successfully`,
        userID: userID,
        roleID: roleID
      });
    });
  });
});

// GET ALL USERS
// Called when admin wants to see all users in the system
router.get('/', (req, res) => {
  const query = `SELECT userID, name, email, role, createdAt FROM user`;

  global.db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.status(200).json(results);
  });
});

module.exports = router;
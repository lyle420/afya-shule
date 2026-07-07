const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// REGISTER NEW STUDENT
// This route is called when a nurse adds a new student to the system
router.post('/', (req, res) => {
  
  // Get student details from the request body
  const { name, dateOfBirth, admissionNo, className, guardianPhone, parentID } = req.body;

  // Check all required fields are provided
  if (!name || !dateOfBirth || !admissionNo || !className || !guardianPhone) {
    return res.status(400).json({ message: 'All student fields are required' });
  }

  // Generate a unique ID for the new student
  const studentID = uuidv4();

  // Save the student to the database
  const query = `INSERT INTO student (studentID, parentID, name, dateOfBirth, admissionNo, className, guardianPhone) VALUES (?, ?, ?, ?, ?, ?, ?)`;

  global.db.query(query, [studentID, parentID || null, name, dateOfBirth, admissionNo, className, guardianPhone], (err, result) => {
    if (err) {
      // If admission number already exists
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: 'A student with this admission number already exists' });
      }
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    // Success — student was saved
    res.status(201).json({
      message: 'Student registered successfully',
      studentID: studentID
    });
  });
});

// GET STUDENT BY ID
// This route is called when a nurse or doctor wants to view a student's details
router.get('/:id', (req, res) => {
  const { id } = req.params;

  const query = 'SELECT * FROM student WHERE studentID = ?';
  global.db.query(query, [id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.status(200).json(results[0]);
  });
});

// GET ALL STUDENTS
// This route returns all students in the system
router.get('/', (req, res) => {
  const query = 'SELECT * FROM student';
  global.db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.status(200).json(results);
  });
});

module.exports = router;
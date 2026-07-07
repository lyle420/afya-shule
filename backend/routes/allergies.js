const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// ADD A NEW ALLERGY FOR A STUDENT
// Called when a nurse documents a student's allergy
router.post('/', (req, res) => {

  // Get allergy details from request body
  const { studentID, allergen, severity, recordedBy } = req.body;

  // Check all required fields are provided
  if (!studentID || !allergen || !severity) {
    return res.status(400).json({ message: 'studentID, allergen and severity are required' });
  }

  // Check severity is one of the accepted values
  const validSeverity = ['Mild', 'Moderate', 'Severe'];
  if (!validSeverity.includes(severity)) {
    return res.status(400).json({ message: 'Severity must be Mild, Moderate or Severe' });
  }

  // Generate unique allergy ID
  const allergyID = uuidv4();

  // Save allergy to database
  const query = `INSERT INTO allergy_profile (allergyID, studentID, allergen, severity, recordedBy, dateAdded) VALUES (?, ?, ?, ?, ?, CURDATE())`;

  global.db.query(query, [allergyID, studentID, allergen, severity, recordedBy || null], (err, result) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    res.status(201).json({
      message: 'Allergy profile added successfully',
      allergyID: allergyID
    });
  });
});

// GET ALL ALLERGIES FOR A SPECIFIC STUDENT
// Called when nurse or doctor wants to check a student's allergy history
router.get('/:studentID', (req, res) => {
  const { studentID } = req.params;

  const query = `SELECT ap.*, s.name as studentName 
                 FROM allergy_profile ap 
                 JOIN student s ON ap.studentID = s.studentID 
                 WHERE ap.studentID = ?`;

  global.db.query(query, [studentID], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No allergies found for this student' });
    }

    res.status(200).json(results);
  });
});

module.exports = router;
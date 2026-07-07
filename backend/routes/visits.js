const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// RECORD A NEW CLINIC VISIT
// Called when a nurse records a student's visit to the clinic
// RECORD A NEW CLINIC VISIT
// Called when a nurse records a student's visit to the clinic
router.post('/', (req, res) => {

  // Get visit details from request body
  const { studentID, nurseID, symptoms, diagnosis } = req.body;

  // Check all required fields are provided
  if (!studentID || !nurseID) {
    return res.status(400).json({ message: 'studentID and nurseID are required' });
  }

  // Generate unique visit ID
  const visitID = uuidv4();

  // Count how many visits already exist today, to number this one
  const countQuery = `SELECT COUNT(*) AS todayCount FROM clinical_visit WHERE DATE(visitDate) = CURDATE()`;

  global.db.query(countQuery, (countErr, countResult) => {
    if (countErr) {
      return res.status(500).json({ message: 'Database error', error: countErr.message });
    }

    // Build the human-friendly visit code e.g. V-06/07/26-001
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    const number = String(countResult[0].todayCount + 1).padStart(3, '0');
    const visitCode = `V-${dd}/${mm}/${yy}-${number}`;

    // Save visit to database
    const query = `INSERT INTO clinical_visit (visitID, studentID, nurseID, symptoms, diagnosis, visitCode) VALUES (?, ?, ?, ?, ?, ?)`;

    global.db.query(query, [visitID, studentID, nurseID, symptoms || null, diagnosis || null, visitCode], (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      // Visit saved successfully
      res.status(201).json({
        message: 'Clinic visit recorded successfully',
        visitID: visitID,
        visitCode: visitCode
      });
    });
  });
});
// DIAGNOSIS REPORT
// Returns a count of each diagnosis so recurring illnesses stand out
router.get('/report/diagnoses', (req, res) => {

  const query = `SELECT diagnosis, COUNT(*) AS total
                 FROM clinical_visit
                 WHERE diagnosis IS NOT NULL AND diagnosis != ''
                 GROUP BY diagnosis
                 ORDER BY total DESC`;

  global.db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.status(200).json(results);
  });
});
// GET ALL VISITS FOR A SPECIFIC STUDENT
// Called when nurse/doctor/parent wants to see a student's visit history
router.get('/student/:studentID', (req, res) => {
  const { studentID } = req.params;

  const query = `SELECT cv.*, s.name as studentName 
                 FROM clinical_visit cv 
                 JOIN student s ON cv.studentID = s.studentID 
                 WHERE cv.studentID = ? 
                 ORDER BY cv.visitDate DESC`;

  global.db.query(query, [studentID], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No visits found for this student' });
    }

    res.status(200).json(results);
  });
});

// GET A SINGLE VISIT BY ID
// Called when nurse wants to view details of one specific visit
router.get('/:visitID', (req, res) => {
  const { visitID } = req.params;

  const query = `SELECT cv.*, s.name as studentName 
                 FROM clinical_visit cv 
                 JOIN student s ON cv.studentID = s.studentID 
                 WHERE cv.visitID = ?`;

  global.db.query(query, [visitID], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Visit not found' });
    }

    res.status(200).json(results[0]);
  });
});

module.exports = router;
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// ADD A NEW PRESCRIPTION WITH AUTOMATIC ALLERGY CROSS-CHECK
// This is the most important route — it checks if the drug conflicts
// with the student's documented allergies before saving
router.post('/', (req, res) => {

  // Get prescription details from request body
  const { visitID, studentID, drugName, dosage, frequency } = req.body;

  // Check all required fields are provided
  if (!visitID || !studentID || !drugName || !dosage || !frequency) {
    return res.status(400).json({ message: 'All prescription fields are required' });
  }

  // STEP 1 — Check student's allergy profile for any conflicts
  // This is the checkConflict() logic from your class diagram
  const allergyQuery = `SELECT * FROM allergy_profile WHERE studentID = ?`;

  global.db.query(allergyQuery, [studentID], (err, allergies) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    // STEP 2 — Compare drug name against every allergen on file
    let allergyFlag = false;
    let conflictingAllergy = null;

    allergies.forEach((allergy) => {
      // Check if drug name matches any allergen (case insensitive)
      if (drugName.toLowerCase().includes(allergy.allergen.toLowerCase()) ||
          allergy.allergen.toLowerCase().includes(drugName.toLowerCase())) {
        allergyFlag = true;
        conflictingAllergy = allergy;
      }
    });

    // STEP 3 — Generate unique prescription ID
    const prescriptionID = uuidv4();

    // STEP 4 — Save prescription to database with allergyFlag
    const prescQuery = `INSERT INTO prescription 
      (prescriptionID, visitID, allergyID, drugName, dosage, frequency, allergyFlag) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`;

    const allergyID = conflictingAllergy ? conflictingAllergy.allergyID : null;

    global.db.query(prescQuery, [prescriptionID, visitID, allergyID, drugName, dosage, frequency, allergyFlag], (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      // STEP 5 — Return response
      // If conflict found — warn the nurse
      if (allergyFlag) {
        return res.status(200).json({
          message: '⚠️ ALLERGY CONFLICT DETECTED',
          warning: `${drugName} conflicts with documented allergy: ${conflictingAllergy.allergen} (${conflictingAllergy.severity})`,
          allergyFlag: true,
          prescriptionID: prescriptionID
        });
      }

      // No conflict — prescription saved normally
      res.status(201).json({
        message: 'Prescription saved successfully',
        allergyFlag: false,
        prescriptionID: prescriptionID
      });
    });
  });
});

// GET ALL PRESCRIPTIONS FOR A SPECIFIC VISIT
// Called when nurse or doctor wants to see what was prescribed during a visit
router.get('/visit/:visitID', (req, res) => {
  const { visitID } = req.params;

  const query = `SELECT * FROM prescription WHERE visitID = ?`;

  global.db.query(query, [visitID], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No prescriptions found for this visit' });
    }

    res.status(200).json(results);
  });
});

module.exports = router;
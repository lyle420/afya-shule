const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// LOG A NEW ACTION
// Called automatically whenever a user does something important in the system
router.post('/', (req, res) => {

  const { userID, action, entityAffected, ipAddress } = req.body;

  if (!userID || !action) {
    return res.status(400).json({ message: 'userID and action are required' });
  }

  const logID = uuidv4();

  const query = `INSERT INTO audit_log (logID, userID, action, entityAffected, ipAddress) VALUES (?, ?, ?, ?, ?)`;

  global.db.query(query, [logID, userID, action, entityAffected || null, ipAddress || null], (err, result) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    res.status(201).json({
      message: 'Action logged successfully',
      logID: logID
    });
  });
});

// GET ALL AUDIT LOGS
// Called when admin wants to see everything that has happened in the system
router.get('/', (req, res) => {

  const query = `SELECT al.*, u.name as userName, u.role 
                 FROM audit_log al 
                 JOIN user u ON al.userID = u.userID 
                 ORDER BY al.timestamp DESC`;

  global.db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No audit logs found' });
    }

    res.status(200).json(results);
  });
});

module.exports = router;
const express = require('express');
const router = express.Router();

// GET ALL DRUGS
// This route returns the list of available drugs for the prescription dropdown
router.get('/', (req, res) => {

  const query = `SELECT * FROM drug ORDER BY drugName`;

  global.db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    res.json(results);
  });
});

module.exports = router;
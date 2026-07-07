const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

// LOGIN ROUTE
router.post('/login', (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ message: 'Email, password and role are required' });
  }

  const query = 'SELECT * FROM user WHERE email = ?';
  global.db.query(query, [email], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = results[0];

    const passwordMatch = password === user.password;
    if (!passwordMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // ROLE CHECK — the selected role must match the user's actual role
    if (user.role.toLowerCase() !== role.toLowerCase()) {
      return res.status(403).json({ message: 'You do not have access as ' + role });
    }

    const token = jwt.sign(
      { userID: user.userID, role: user.role },
      'afyashule_secret_key',
      { expiresIn: '8h' }
    );

    res.status(200).json({
      message: 'Login successful',
      token: token,
      role: user.role,
      name: user.name
    });
  });
});

module.exports = router;
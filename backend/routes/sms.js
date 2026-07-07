const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

// SEND SMS NOTIFICATION TO PARENT
router.post('/send', (req, res) => {

  const { visitID, parentID, recipientPhone, message } = req.body;

  if (!visitID || !parentID || !recipientPhone || !message) {
    return res.status(400).json({ message: 'visitID, parentID, recipientPhone and message are required' });
  }

  // Initialize Africa's Talking inside route so .env is already loaded
  const AfricasTalking = require('africastalking');
  const africastalking = AfricasTalking({
    apiKey: process.env.AT_API_KEY,
    username: process.env.AT_USERNAME
  });
  const sms = africastalking.SMS;

  sms.send({
    to: [recipientPhone],
    message: message,
    from: 'AFYASHULE'
  })
  .then((response) => {
    const notificationID = uuidv4();
    const status = 'Sent';

    const query = `INSERT INTO sms_notification 
      (notificationID, visitID, parentID, recipientPhone, message, status) 
      VALUES (?, ?, ?, ?, ?, ?)`;

    global.db.query(query, [notificationID, visitID, parentID, recipientPhone, message, status], (err, result) => {
      if (err) {
        return res.status(500).json({ message: 'SMS sent but failed to save', error: err.message });
      }

      res.status(201).json({
        message: 'SMS sent and saved successfully',
        notificationID: notificationID,
        status: status,
        response: response.SMSMessageData
      });
    });
  })
  .catch((err) => {
    res.status(500).json({ message: 'Failed to send SMS', error: err.message });
  });
});

// GET ALL NOTIFICATIONS FOR A SPECIFIC PARENT
router.get('/:parentID', (req, res) => {
  const { parentID } = req.params;

  const query = `SELECT * FROM sms_notification WHERE parentID = ? ORDER BY sentAt DESC`;

  global.db.query(query, [parentID], (err, results) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'No notifications found for this parent' });
    }

    res.status(200).json(results);
  });
});

module.exports = router;
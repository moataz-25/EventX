const express = require('express');
const router = express.Router();
const { getAttendeeInsights, getSalesOverview } = require('../controllers/analyticsController');
const { getSummary } = require('../controllers/analyticsController');
const { verifyToken } = require("../middleware/authMiddleware");  // <-- ADD THIS
// optionally add auth middleware if you want admin-only

// Then use verifyToken instead of authMiddleware

router.get('/attendees', getAttendeeInsights);
router.get('/sales', getSalesOverview);
router.get('/summary', verifyToken, getSummary);
// router.get('/summary', authMiddleware, getSummary);

module.exports = router;

// controllers/analyticsController.js
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');

// helper: simple age bucket
function bucketAge(age) {
  if (age >= 18 && age <= 24) return '18-24';
  if (age >= 25 && age <= 34) return '25-34';
  if (age >= 35 && age <= 44) return '35-44';
  if (age >= 45 && age <= 54) return '45-54';
  return '55+';
}

// GET /api/analytics/attendees
exports.getAttendeeInsights = async (req, res) => {
  try {
    const users = await User.find({ role: 'user' });

    // counters
    const ageGroups = {};
    const genderCounts = {};
    const locationCounts = {};
    const interestCounts = {};

    for (const user of users) {
      // age
      const bucket = bucketAge(user.age || 0);
      ageGroups[bucket] = (ageGroups[bucket] || 0) + 1;

      // gender
      if (user.gender) {
        genderCounts[user.gender] = (genderCounts[user.gender] || 0) + 1;
      }

      // location
      if (user.location) {
        locationCounts[user.location] = (locationCounts[user.location] || 0) + 1;
      }

      // interests (array)
      if (Array.isArray(user.interests)) {
        for (const interest of user.interests) {
          interestCounts[interest] = (interestCounts[interest] || 0) + 1;
        }
      }
    }

    res.json({
      totalAttendees: users.length,
      ageGroups,
      genderCounts,
      locationCounts,
      interestCounts,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/analytics/sales
exports.getSalesOverview = async (req, res) => {
  try {
    const tickets = await Ticket.find().populate('event');
    let totalRevenue = 0;
    const eventSales = {};

    for (const ticket of tickets) {
      totalRevenue += ticket.price || (ticket.event ? ticket.event.price : 0);
      if (ticket.event) {
        const eTitle = ticket.event.title;
        eventSales[eTitle] = (eventSales[eTitle] || 0) + 1;
      }
    }

    res.json({
      totalTickets: tickets.length,
      totalRevenue,
      eventSales, // how many tickets per event
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getSummary = async (req, res) => {
  try {
    const totalEvents = await Event.countDocuments();
    const totalAttendees = await Ticket.countDocuments({ status: 'active' });
    const revenueAgg = await Ticket.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: '$price' } } }
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;

    res.json({ totalEvents, totalAttendees, totalRevenue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to get summary' });
  }
};
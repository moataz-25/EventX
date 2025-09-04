// seed.js
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Event = require('./models/Event');
const Ticket = require('./models/Ticket');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/eventx';

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB connected...');

    // Clean up
    await User.deleteMany({});
    await Event.deleteMany({});
    await Ticket.deleteMany({});
    console.log('Collections cleared.');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = new User({
      name: 'Admin User',
      email: 'admin@example.com',
      password: adminPassword,
      role: 'admin',
    });
    await admin.save();

    // Create sample attendees
    const attendeesData = [
      { name: 'Alice', email: 'alice@example.com', age: 24, gender: 'Female', location: 'Colombo', interests: ['Music', 'Food'] },
      { name: 'Bob', email: 'bob@example.com', age: 32, gender: 'Male', location: 'Kandy', interests: ['Tech', 'Sports'] },
      { name: 'Charlie', email: 'charlie@example.com', age: 29, gender: 'Male', location: 'Galle', interests: ['Travel', 'Music'] },
    ];

    const attendees = [];
    for (const data of attendeesData) {
      const hashed = await bcrypt.hash('password123', 10);
      const user = new User({ ...data, password: hashed, role: 'user' });
      await user.save();
      attendees.push(user);
    }
    console.log(`${attendees.length} attendees created.`);

    // Create sample events
    const eventsData = [
      {
        title: 'EDM Night',
        description: 'A night full of electronic music.',
        date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
        venue: 'City Arena',
        price: 2500,
        totalSeats: 100,
        bookedSeats: 0,
        createdBy: admin._id,
      },
      {
        title: 'Food Festival',
        description: 'Taste food from all around the world.',
        date: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
        venue: 'Town Square',
        price: 1000,
        totalSeats: 200,
        bookedSeats: 0,
        createdBy: admin._id,
      },
    ];

    const events = await Event.insertMany(eventsData);
    console.log(`${events.length} events created.`);

    // Optionally: create some tickets
    const sampleTickets = [
      { user: attendees[0]._id, event: events[0]._id, seatNo: 'A1', price: events[0].price, status: 'active' },
      { user: attendees[1]._id, event: events[0]._id, seatNo: 'A2', price: events[0].price, status: 'active' },
      { user: attendees[2]._id, event: events[1]._id, seatNo: 'B1', price: events[1].price, status: 'active' },
    ];
    await Ticket.insertMany(sampleTickets);
    console.log(`${sampleTickets.length} tickets created.`);

    console.log('✅ Database seeding complete.');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seed();
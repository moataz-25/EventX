const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');
const QRCode = require('qrcode');

// Book a ticket
exports.bookTicket = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const userId = req.user.id;
    const { eventId, seatNo } = req.body;

    // Step 1: Check and increment booked seats atomically
    const event = await Event.findOneAndUpdate(
      { _id: eventId, bookedSeats: { $lt: mongoose.Types.Decimal128.fromString('' + Number.MAX_SAFE_INTEGER) } }, // prevents oversell
      { $inc: { bookedSeats: 1 } },
      { new: true, session }
    );

    // Better: explicitly check capacity
    if (!event || event.bookedSeats > event.totalSeats) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: 'No seats left for this event' });
    }

    // Step 2 (optional seat map check)
    if (seatNo) {
      const seatTaken = await Ticket.findOne({ event: eventId, seatNo, status: 'active' }).session(session);
      if (seatTaken) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({ message: 'Seat already booked' });
      }
    }

    // Step 3: Generate QR code
    const qrPayload = JSON.stringify({
      ticketFor: eventId,
      user: userId,
      seat: seatNo || null,
      timestamp: new Date().toISOString(),
    });
    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload);

    // Step 4: Create the ticket
    const ticket = new Ticket({
      user: userId,
      event: eventId,
      seatNo: seatNo || null,
      price: event.price,
      qrCode: qrCodeDataUrl,
      status: 'active',
    });

    await ticket.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      ticket,
      seatsLeft: event.totalSeats - event.bookedSeats, // <-- This is how you know seats available
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all tickets of logged-in user
exports.getMyTickets = async (req, res) => {
  try {
    const userId = req.user.id;

    const tickets = await Ticket.find({ user: userId, status: 'active' }).populate('event');
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.cancelTicket = async (req, res) => {
  const ticketId = req.params.id;
  const userId = req.user.id;
  const userRole = req.user.role;

  try {
    const ticket = await Ticket.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    // Only the owner of the ticket or an admin can cancel
    if (ticket.user.toString() !== userId && userRole !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Already cancelled?
    if (ticket.status === 'cancelled') {
      return res.status(400).json({ message: 'Ticket already cancelled' });
    }

    ticket.status = 'cancelled';
    await ticket.save();

    res.json({ message: 'Ticket cancelled successfully', ticket });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
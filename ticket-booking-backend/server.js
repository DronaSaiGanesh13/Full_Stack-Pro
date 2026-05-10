const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const razorpay = new Razorpay({
  key_id: 'YOUR_RAZORPAY_KEY_ID',
  key_secret: 'YOUR_RAZORPAY_KEY_SECRET'
});

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'YOUR_EMAIL@gmail.com',
    pass: 'YOUR_EMAIL_PASSWORD'
  }
});

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// ─── Database Emulation ────────────────────────────────────────────────────────
const DB_FILE = path.join(__dirname, 'db.json');

const defaultData = {
  events: [
   
    {
      id: 'evt-65423758',
      name: 'demo',
      department: 'Computer Science & Engineering',
      date: '2025-05-10',
      time: '10:00 AM',
      venue: 'Main Auditorium, Block-A',
      price: 150,
      totalTickets: 300,
      availableTickets: 300,
      description: 'An exciting annual technical festival featuring hackathons, coding contests, and expert seminars.',
      organizer: 'CSE Student Association',
      coverImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
    },
     {
      id: 'evt-001',
      name: 'TechFest 2025 – Code & Create',
      department: 'Computer Science & Engineering',
      date: '2025-05-10',
      time: '10:00 AM',
      venue: 'Main Auditorium, Block-A',
      price: 150,
      totalTickets: 300,
      availableTickets: 300,
      description: 'An exciting annual technical festival featuring hackathons, coding contests, and expert seminars.',
      organizer: 'CSE Student Association',
      coverImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'evt-002',
      name: 'AI & Future Tech Summit',
      department: 'Data Science & AI',
      date: '2025-06-15',
      time: '09:00 AM',
      venue: 'Virtual Hall / Seminar Room 3',
      price: 0,
      totalTickets: 100,
      availableTickets: 100,
      description: 'A deep dive into Generative AI, LLMs, and their applications in modern software engineering.',
      organizer: 'AI Research Wing',
      coverImage: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'evt-003',
      name: 'Startup Pitch Desk 2025',
      department: 'MBA',
      date: '2025-07-01',
      time: '02:00 PM',
      venue: 'Business Incubator Hub',
      price: 500,
      totalTickets: 50,
      availableTickets: 50,
      description: 'Got an idea? Pitch it to top angel investors and win seed funding up to $10,000.',
      organizer: 'Entrepreneurship Cell',
      coverImage: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=800&auto=format&fit=crop&q=80',
    }
  ],
  bookings: [],
  waitlist: [],
  users: []
};

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2));
    return defaultData;
  }
  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  // Ensure users array exists for backward compatibility with older db.json
  if (!data.users) {
    data.users = [];
    writeDB(data);
  }
  return data;
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateBooking(body, event) {
  const errors = {};

  if (!body.name || body.name.trim() === '') errors.name = 'Name is required.';
  if (!body.email || body.email.trim() === '') errors.email = 'Email is required.';
  else if (!EMAIL_REGEX.test(body.email.trim())) errors.email = 'Please enter a valid email address.';
  if (!body.department || body.department.trim() === '') errors.department = 'Department is required.';

  const age = Number(body.age);
  if (!body.age && body.age !== 0) errors.age = 'Age is required.';
  else if (!Number.isInteger(age) || age <= 0) errors.age = 'Age must be a positive whole number.';

  const tickets = Number(body.tickets);
  if (!body.tickets && body.tickets !== 0) errors.tickets = 'Number of tickets is required.';
  else if (!Number.isInteger(tickets) || tickets <= 0) errors.tickets = 'Number of tickets must be a positive whole number.';
  else if (tickets > event.availableTickets) errors.tickets = `Only ${event.availableTickets} ticket(s) are available.`;

  return errors;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET all events
app.get('/api/events', (req, res) => {
  const db = readDB();
  res.json({ success: true, data: db.events });
});

// GET single event by ID
app.get('/api/events/:id', (req, res) => {
  const db = readDB();
  const event = db.events.find(e => e.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  res.json({ success: true, data: event });
});

// POST a new event (Admin)
app.post('/api/events', (req, res) => {
  const db = readDB();
  const { name, department, date, time, venue, price, totalTickets, description, organizer, coverImage } = req.body;
  
  if (!name || !date || !totalTickets) {
    return res.status(400).json({ success: false, message: 'Missing core event fields.' });
  }

  const newEvent = {
    id: `evt-${Date.now()}`,
    name: name.trim(),
    department: department?.trim() || 'General',
    date: date,
    time: time?.trim() || 'TBD',
    venue: venue?.trim() || 'TBD',
    price: Number(price) || 0,
    totalTickets: Number(totalTickets),
    availableTickets: Number(totalTickets),
    description: description?.trim() || '',
    organizer: organizer?.trim() || 'Admin',
    coverImage: coverImage?.trim() || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=80'
  };

  db.events.push(newEvent);
  writeDB(db);

  res.status(201).json({ success: true, data: newEvent });
});

// ─── Authentication Routes ──────────────────────────────────────────────────

const TWILIO_ACCOUNT_SID = 'YOUR_TWILIO_ACCOUNT_SID';
const TWILIO_AUTH_TOKEN = 'YOUR_TWILIO_AUTH_TOKEN';
const TWILIO_VERIFY_SERVICE_SID = 'YOUR_TWILIO_VERIFY_SERVICE_SID';

function formatPhone(num) {
  num = num.trim();
  // Automatically prepend +91 for 10 digit Indian numbers
  if (num.length === 10 && !num.startsWith('+')) {
    return '+91' + num;
  }
  return num;
}

// POST send OTP
app.post('/api/auth/send-otp', async (req, res) => {
  const { mobileNumber } = req.body;
  
  if (!mobileNumber || mobileNumber.trim().length < 10) {
    return res.status(400).json({ success: false, message: 'Please enter a valid mobile number.' });
  }

  const formattedNumber = formatPhone(mobileNumber);

  try {
    const authHeader = 'Basic ' + Buffer.from(TWILIO_ACCOUNT_SID + ':' + TWILIO_AUTH_TOKEN).toString('base64');
    const response = await fetch(`https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SERVICE_SID}/Verifications`, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ To: formattedNumber, Channel: 'sms' })
    });
    
    const data = await response.json();
    if (!response.ok) {
      return res.status(400).json({ success: false, message: data.message || 'Failed to send OTP.' });
    }

    res.json({ success: true, message: 'OTP sent successfully!' });
  } catch (error) {
    console.error('Twilio Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error sending OTP.' });
  }
});

// POST verify OTP
app.post('/api/auth/verify-otp', async (req, res) => {
  const { mobileNumber, otp } = req.body;
  const db = readDB();

  if (!mobileNumber || !otp) {
    return res.status(400).json({ success: false, message: 'Mobile number and OTP are required.' });
  }

  const formattedNumber = formatPhone(mobileNumber);

  try {
    const authHeader = 'Basic ' + Buffer.from(TWILIO_ACCOUNT_SID + ':' + TWILIO_AUTH_TOKEN).toString('base64');
    const response = await fetch(`https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SERVICE_SID}/VerificationCheck`, {
      method: 'POST',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({ To: formattedNumber, Code: otp })
    });
    
    const data = await response.json();
    
    if (!response.ok || data.status !== 'approved') {
      return res.status(400).json({ success: false, message: data.message || 'Invalid or expired OTP.' });
    }

    // OTP verified successfully. Find or create user
  let user = db.users.find(u => u.mobileNumber === mobileNumber);
  
  if (!user) {
    user = {
      id: uuidv4(),
      mobileNumber,
      registeredAt: new Date().toISOString()
    };
    db.users.push(user);
    writeDB(db);
  }

    res.json({ 
      success: true, 
      message: 'Login successful!',
      data: { id: user.id, mobileNumber: user.mobileNumber } 
    });
  } catch (error) {
    console.error('Twilio Verify Error:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error verifying OTP.' });
  }
});

// GET all bookings (Admin View)
app.get('/api/admin/bookings', (req, res) => {
  const db = readDB();
  res.json({ success: true, data: db.bookings });
});

// GET waitlist (Admin View)
app.get('/api/admin/waitlist', (req, res) => {
  const db = readDB();
  res.json({ success: true, data: db.waitlist });
});

// POST create payment order
app.post('/api/payment/create-order', async (req, res) => {
  const db = readDB();
  const event = db.events.find(e => e.id === req.body.eventId);
  
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });

  const tickets = Number(req.body.tickets);
  if (!tickets || tickets <= 0) return res.status(400).json({ success: false, message: 'Invalid ticket count.' });
  if (tickets > event.availableTickets) return res.status(400).json({ success: false, message: 'Not enough tickets available.' });

  const totalAmount = tickets * event.price;

  // Free event fast path
  if (totalAmount === 0) {
    return res.json({ success: true, isFree: true });
  }

  try {
    const options = {
      amount: totalAmount * 100, // amount in paise
      currency: "INR",
      receipt: `rcpt_${Date.now()}`
    };
    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });
  } catch (error) {
    console.error('Razorpay Error:', error);
    res.status(500).json({ success: false, message: 'Unable to create payment order.' });
  }
});

// POST a new booking
app.post('/api/bookings', async (req, res) => {
  const db = readDB();
  const event = db.events.find(e => e.id === req.body.eventId);
  
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found.' });
  }

  const errors = validateBooking(req.body, event);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  const tickets = Number(req.body.tickets);
  const totalAmount = tickets * event.price;

  // --- Payment Verification ---
  if (totalAmount > 0) {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;
    
    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed: Missing parameters.' });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', 'STaK9TwpDuAzfkdyUxA0ZH3i')
      .update(body.toString())
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed: Invalid signature.' });
    }
  }

  const bookingId = uuidv4();

  // Generate QR Code data URI
  const qrDataStr = JSON.stringify({ 
    id: bookingId, 
    event: event.name, 
    name: req.body.name, 
    tickets 
  });
  
  let qrCodeDataUri = '';
  try {
    qrCodeDataUri = await QRCode.toDataURL(qrDataStr);
  } catch (err) {
    console.error("QR Generation failed:", err);
  }

  const booking = {
    id: bookingId,
    eventId: event.id,
    name: req.body.name.trim(),
    email: req.body.email.trim(),
    department: req.body.department.trim(),
    age: Number(req.body.age),
    tickets,
    totalAmount,
    eventName: event.name,
    eventDate: event.date,
    eventTime: event.time,
    venue: event.venue,
    bookedAt: new Date().toISOString(),
    qrCode: qrCodeDataUri
  };

  // Deduct tickets and save to DB
  event.availableTickets -= tickets;
  db.bookings.push(booking);
  writeDB(db);

  // Send email (don't wait for it to finish, let it run in background)
  sendTicketEmail(booking, qrCodeDataUri).catch(console.error);

  res.status(201).json({ success: true, data: booking });
});

async function sendTicketEmail(booking, qrCodeDataUri) {
  try {
    const mailOptions = {
      from: '"EduTicket Events" <ganeshdronasai@gmail.com>',
      to: booking.email,
      replyTo: 'ganeshdronasai@gmail.com',
      subject: `Your Ticket Confirmed: ${booking.eventName}`,
      text: `Hi ${booking.name},\n\nYour booking for ${booking.eventName} is confirmed!\nDate: ${booking.eventDate}\nTime: ${booking.eventTime}\nVenue: ${booking.venue}\nAge: ${booking.age}\nTickets: ${booking.tickets}\nAmount Paid: Rs.${booking.totalAmount}\nBooking ID: ${booking.id}\n\nPlease check the HTML version of this email to view your QR Code ticket.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 10px; padding: 20px;">
          <h2 style="color: #2563eb; text-align: center;">🎟️ EduTicket Confirmation</h2>
          <p>Hi <strong>${booking.name}</strong>,</p>
          <p>Your booking for <strong>${booking.eventName}</strong> is confirmed!</p>
          <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Date:</strong> ${booking.eventDate}</p>
            <p><strong>Time:</strong> ${booking.eventTime}</p>
            <p><strong>Venue:</strong> ${booking.venue}</p>
            <p><strong>Age:</strong> ${booking.age}</p>
            <p><strong>Tickets:</strong> ${booking.tickets}</p>
            <p><strong>Amount Paid:</strong> ₹${booking.totalAmount}</p>
            <p><strong>Booking ID:</strong> ${booking.id}</p>
          </div>
          <div style="text-align: center;">
            <p style="color: #64748b; font-size: 14px;">Please show the QR code below at the entry gate.</p>
            <img src="cid:ticket-qrcode" alt="Ticket QR Code" style="width: 200px; height: 200px; border: 1px solid #ccc; border-radius: 10px;" />
          </div>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="text-align: center; color: #94a3b8; font-size: 12px;">© 2026 EduTicket System</p>
        </div>
      `,
      attachments: [
        {
          filename: 'ticket-qr.png',
          path: qrCodeDataUri, 
          cid: 'ticket-qrcode' 
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${booking.email}`);
  } catch (error) {
    console.error(`Failed to send email to ${booking.email}:`, error);
  }
}

// POST join waitlist
app.post('/api/waitlist', (req, res) => {
  const db = readDB();
  const event = db.events.find(e => e.id === req.body.eventId);
  
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  
  if (event.availableTickets > 0) {
    return res.status(400).json({ success: false, message: 'Tickets are still available. Please book normally.' });
  }

  const { name, email, department, age, requestedTickets } = req.body;
  if (!name || !email || !age || !requestedTickets) {
    return res.status(400).json({ success: false, message: 'Missing required waitlist fields.' });
  }

  const waitlistEntry = {
    id: uuidv4(),
    eventId: event.id,
    eventName: event.name,
    name: name.trim(),
    email: email.trim(),
    department: department?.trim() || 'N/A',
    age: Number(age),
    requestedTickets: Number(requestedTickets),
    joinedAt: new Date().toISOString()
  };

  db.waitlist.push(waitlistEntry);
  writeDB(db);

  res.status(201).json({ success: true, data: waitlistEntry });
});

// Health check
app.get('/api/health', (req, res) => res.json({ success: true, message: 'Server is running.' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`🚀 Advanced Ticket Booking Backend running at http://localhost:${PORT}`);
});

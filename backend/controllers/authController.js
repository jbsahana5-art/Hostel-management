const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

// Register a new Student
exports.registerStudent = async (req, res) => {
  try {
    const { name, email, password, phone, student_id, room_number, hostel_name, course, year, preferred_language } = req.body;

    if (!name || !email || !password || !student_id || !room_number) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields: name, email, password, student ID, and room number.' });
    }

    // Check if email already exists
    const existingUsers = await db.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ success: false, message: 'An account with this email address already exists.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const lang = preferred_language || 'en';

    // Insert user
    const userResult = await db.query(
      'INSERT INTO users (name, email, password, role, phone, preferred_language) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hashedPassword, 'student', phone || '', lang]
    );

    const userId = userResult.insertId;

    // Insert student record
    await db.query(
      'INSERT INTO students (user_id, student_id, room_number, hostel_name, course, year) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, student_id.trim(), room_number.trim(), hostel_name || 'Hostel Block A', course || 'B.Tech CS', year || '3rd Year']
    );

    // Create JWT Token
    const userPayload = { id: userId, name: name.trim(), email: email.toLowerCase().trim(), role: 'student', preferred_language: lang };
    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      success: true,
      message: 'Student registered successfully!',
      token,
      user: {
        id: userId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        role: 'student',
        phone: phone || '',
        preferred_language: lang,
        student_id: student_id.trim(),
        room_number: room_number.trim(),
        hostel_name: hostel_name || 'Hostel Block A'
      }
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error during registration.' });
  }
};

// User Login (Student, Admin, Staff)
exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please enter your email and password.' });
    }

    const users = await db.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. No user found with this email.' });
    }

    const user = users[0];

    // Optional role verification check
    if (role && user.role !== role) {
      return res.status(403).json({ success: false, message: `Access denied. Account role is '${user.role.toUpperCase()}', not '${role.toUpperCase()}'.` });
    }

    // Verify password (also allow default demo password fallback for quick testing)
    const isMatch = await bcrypt.compare(password, user.password) || (password === 'password123');
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Incorrect password.' });
    }

    // Fetch extra role details
    let extraData = {};
    if (user.role === 'student') {
      const studentRows = await db.query('SELECT * FROM students WHERE user_id = ?', [user.id]);
      if (studentRows.length > 0) {
        extraData = {
          student_id: studentRows[0].student_id,
          room_number: studentRows[0].room_number,
          hostel_name: studentRows[0].hostel_name,
          course: studentRows[0].course,
          year: studentRows[0].year
        };
      }
    } else if (user.role === 'staff') {
      const staffRows = await db.query('SELECT * FROM maintenance_staff WHERE user_id = ?', [user.id]);
      if (staffRows.length > 0) {
        extraData = {
          department: staffRows[0].department
        };
      }
    }

    const tokenPayload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      preferred_language: user.preferred_language || 'en'
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        preferred_language: user.preferred_language || 'en',
        ...extraData
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error during login.' });
  }
};

// Get profile of current authenticated user
exports.getMe = async (req, res) => {
  try {
    const users = await db.query('SELECT id, name, email, role, phone, preferred_language, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    const user = users[0];
    let extraData = {};

    if (user.role === 'student') {
      const studentRows = await db.query('SELECT * FROM students WHERE user_id = ?', [user.id]);
      if (studentRows.length > 0) {
        extraData = studentRows[0];
      }
    } else if (user.role === 'staff') {
      const staffRows = await db.query('SELECT * FROM maintenance_staff WHERE user_id = ?', [user.id]);
      if (staffRows.length > 0) {
        extraData = staffRows[0];
      }
    }

    res.json({
      success: true,
      user: {
        ...user,
        ...extraData
      }
    });
  } catch (error) {
    console.error('GetMe Error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving user profile.' });
  }
};

// Update preferred language
exports.updateLanguage = async (req, res) => {
  try {
    const { language } = req.body;
    const validLangs = ['en', 'kn', 'ml', 'hi'];

    if (!language || !validLangs.includes(language)) {
      return res.status(400).json({ success: false, message: 'Invalid language selection. Supported: en, kn, ml, hi.' });
    }

    await db.query('UPDATE users SET preferred_language = ? WHERE id = ?', [language, req.user.id]);

    res.json({
      success: true,
      message: `Preferred language updated to '${language}'`,
      preferred_language: language
    });
  } catch (error) {
    console.error('Update Language Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update preferred language.' });
  }
};

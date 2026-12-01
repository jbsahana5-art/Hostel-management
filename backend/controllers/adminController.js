const db = require('../config/db');
const complaintController = require('./complaintController');

// Assign staff to complaint (Admin)
exports.assignStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const staff_id = req.body.staff_id || req.body.staffId;

    if (!staff_id) {
      return res.status(400).json({ success: false, message: 'Please select a maintenance staff member to assign.' });
    }

    const complaints = await db.query('SELECT * FROM complaints WHERE id = ?', [id]);
    if (!complaints || complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const complaint = complaints[0];
    
    // Resolve target staff user ID & staff name
    let targetStaffUserId = parseInt(staff_id, 10);
    let staffName = 'Maintenance Staff';

    const staffUsers = await db.query('SELECT id, name FROM users WHERE id = ?', [targetStaffUserId]);
    if (staffUsers && staffUsers.length > 0) {
      staffName = staffUsers[0].name;
    } else {
      const msRows = await db.query('SELECT user_id FROM maintenance_staff WHERE id = ?', [targetStaffUserId]);
      if (msRows && msRows.length > 0) {
        targetStaffUserId = msRows[0].user_id;
        const uRows = await db.query('SELECT name FROM users WHERE id = ?', [targetStaffUserId]);
        if (uRows && uRows.length > 0) staffName = uRows[0].name;
      }
    }

    // Update complaint record
    await db.query(
      `UPDATE complaints SET assigned_staff_id = ?, status = 'Assigned', updated_at = NOW() WHERE id = ?`,
      [targetStaffUserId, id]
    );

    const historyComment = req.body.comment || `Assigned to ${staffName}`;

    // Add status history entry
    await db.query(
      `INSERT INTO complaint_status_history (complaint_id, status, changed_by, comment)
       VALUES (?, ?, ?, ?)`,
      [id, 'Assigned', req.user ? req.user.id : 2, historyComment]
    );

    // Create notifications for Student & Staff
    await db.query(
      `INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)`,
      [complaint.student_id, id, `Your complaint ${complaint.complaint_id} has been assigned to ${staffName}.`]
    );

    await db.query(
      `INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)`,
      [targetStaffUserId, id, `You have been assigned complaint ${complaint.complaint_id}.`]
    );

    res.json({
      success: true,
      message: `Complaint assigned to ${staffName} successfully!`,
      assigned_staff_id: targetStaffUserId,
      assigned_staff_name: staffName,
      status: 'Assigned'
    });
  } catch (error) {
    console.error('Assign Staff Error:', error);
    res.status(500).json({ success: false, message: 'Failed to assign staff to complaint.' });
  }
};

// Update Priority (Admin)
exports.updatePriority = async (req, res) => {
  try {
    const { id } = req.params;
    const { priority } = req.body;
    const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];

    if (!priority || !validPriorities.includes(priority)) {
      return res.status(400).json({ success: false, message: 'Invalid priority selection. Allowed: Low, Medium, High, Urgent.' });
    }

    await db.query(`UPDATE complaints SET priority = ?, updated_at = NOW() WHERE id = ?`, [priority, id]);

    res.json({
      success: true,
      message: `Priority updated to ${priority}`,
      priority
    });
  } catch (error) {
    console.error('Update Priority Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update complaint priority.' });
  }
};

// Update Status (Admin)
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, comment } = req.body;
    const validStatuses = ['Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status selection.' });
    }

    const complaints = await db.query('SELECT * FROM complaints WHERE id = ?', [id]);
    if (complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const complaint = complaints[0];

    await db.query(`UPDATE complaints SET status = ?, updated_at = NOW() WHERE id = ?`, [status, id]);

    // Insert history
    await db.query(
      `INSERT INTO complaint_status_history (complaint_id, status, changed_by, comment) VALUES (?, ?, ?, ?)`,
      [id, status, req.user ? req.user.id : 2, comment || `Status updated to ${status} by Admin`]
    );

    // Notify Student
    await db.query(
      `INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)`,
      [complaint.student_id, id, `Status for your complaint ${complaint.complaint_id} changed to ${status}.`]
    );

    res.json({
      success: true,
      message: `Complaint status updated to ${status}`,
      status
    });
  } catch (error) {
    console.error('Update Status Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update complaint status.' });
  }
};

// Get list of maintenance staff
exports.getStaffList = async (req, res) => {
  try {
    let staff = await db.query(
      `SELECT ms.id AS ms_id, ms.user_id AS id, ms.department, ms.phone, u.name, u.email
       FROM maintenance_staff ms
       JOIN users u ON ms.user_id = u.id`
    );

    if (!Array.isArray(staff) || staff.length === 0) {
      const msRows = await db.query('SELECT * FROM maintenance_staff');
      if (Array.isArray(msRows)) {
        staff = msRows.map(m => ({
          id: m.user_id || m.id,
          ms_id: m.id,
          user_id: m.user_id || m.id,
          department: m.department,
          phone: m.phone,
          name: m.name || 'Staff Member',
          email: m.email || ''
        }));
      }
    }

    res.json({
      success: true,
      count: staff ? staff.length : 0,
      staff: staff || []
    });
  } catch (error) {
    console.error('Get Staff List Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve staff directory.' });
  }
};

// Get list of students (with optional search by name, student_id, room_number)
exports.getStudentsList = async (req, res) => {
  try {
    const searchQuery = (req.query.name || req.query.search || req.query.q || '').trim();
    let students = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.preferred_language, u.created_at,
              s.student_id, s.room_number, s.hostel_name, s.course, s.year
       FROM users u
       LEFT JOIN students s ON u.id = s.user_id
       WHERE u.role = 'student'`
    );

    if (!Array.isArray(students)) students = [];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      students = students.filter(s =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.student_id && s.student_id.toLowerCase().includes(q)) ||
        (s.room_number && s.room_number.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q))
      );
    }

    res.json({
      success: true,
      count: students.length,
      students
    });
  } catch (error) {
    console.error('Get Students List Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve students list.' });
  }
};

// Get single student by ID with profile details (GET /api/admin/students/:studentId)
exports.getStudentById = async (req, res) => {
  try {
    const { studentId } = req.params;
    let students = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.preferred_language, u.created_at,
              s.student_id, s.room_number, s.hostel_name, s.course, s.year
       FROM users u
       LEFT JOIN students s ON u.id = s.user_id
       WHERE u.id = ? AND u.role = 'student'`,
      [studentId]
    );

    if (!students || students.length === 0) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }

    res.json({
      success: true,
      student: students[0]
    });
  } catch (error) {
    console.error('Get Student By Id Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve student details.' });
  }
};

// Get complaints belonging to a specific student (GET /api/admin/students/:studentId/complaints)
exports.getStudentComplaints = async (req, res) => {
  try {
    const { studentId } = req.params;
    let complaints = await db.query(
      `SELECT c.*, 
              u.name AS student_name, 
              u.email AS student_email 
       FROM complaints c 
       LEFT JOIN users u ON c.student_id = u.id 
       WHERE c.student_id = ? 
       ORDER BY c.id DESC`,
      [studentId]
    );

    if (Array.isArray(complaints)) {
      complaints = complaints.filter(c => c.student_id == studentId);
    } else {
      complaints = [];
    }

    res.json({
      success: true,
      count: complaints.length,
      complaints
    });
  } catch (error) {
    console.error('Get Student Complaints Error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve student complaints.' });
  }
};

// Register a complaint on behalf of a student (POST /api/admin/complaints)
exports.createAdminComplaint = async (req, res) => {
  try {
    const { student_id, title, category, description, priority, room_number } = req.body;

    if (!student_id || !title || !category || !description) {
      return res.status(400).json({ success: false, message: 'Missing required complaint parameters (student_id, title, category, description).' });
    }

    // Verify student exists in DB
    const studentUsers = await db.query(
      `SELECT u.id, u.name, s.room_number FROM users u LEFT JOIN students s ON u.id = s.user_id WHERE u.id = ?`,
      [student_id]
    );

    if (!studentUsers || studentUsers.length === 0) {
      return res.status(404).json({ success: false, message: 'Specified student was not found.' });
    }

    const studentRecord = studentUsers[0];
    const assignedRoom = (room_number || studentRecord.room_number || '304-B').trim();
    const assignedPriority = priority || 'Medium';

    const complaint_id = await complaintController.generateComplaintId();

    const result = await db.query(
      `INSERT INTO complaints (complaint_id, student_id, title, category, description, room_number, priority, image_path, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'Pending')`,
      [complaint_id, student_id, title.trim(), category, description.trim(), assignedRoom, assignedPriority]
    );

    const newId = result.insertId || result.id || (Math.floor(Math.random() * 1000) + 10);

    // Insert complaint status history record
    await db.query(
      `INSERT INTO complaint_status_history (complaint_id, status, changed_by, comment)
       VALUES (?, ?, ?, ?)`,
      [newId, 'Pending', req.user.id, 'Complaint registered on behalf of student by Warden']
    );

    // Create notification for student
    await db.query(
      `INSERT INTO notifications (user_id, complaint_id, message)
       VALUES (?, ?, ?)`,
      [student_id, newId, `Your complaint ${complaint_id} has been registered by the Warden.`]
    );

    const createdComplaint = {
      id: newId,
      complaint_id,
      student_id,
      student_name: studentRecord.name,
      title: title.trim(),
      category,
      description: description.trim(),
      room_number: assignedRoom,
      priority: assignedPriority,
      image_path: null,
      status: 'Pending',
      created_at: new Date()
    };

    res.status(201).json({
      success: true,
      message: `Complaint registered successfully for ${studentRecord.name}`,
      complaint: createdComplaint
    });
  } catch (error) {
    console.error('Create Admin Complaint Error:', error);
    res.status(500).json({ success: false, message: 'Failed to register complaint for student.' });
  }
};

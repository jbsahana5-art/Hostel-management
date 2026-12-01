const db = require('../config/db');

// Helper to generate unique complaint ID e.g. SH-2026-0004
async function generateComplaintId() {
  const currentYear = new Date().getFullYear();
  const complaints = await db.query('SELECT complaint_id FROM complaints');
  
  let maxNum = 0;
  if (Array.isArray(complaints)) {
    for (const c of complaints) {
      if (c && c.complaint_id) {
        const parts = c.complaint_id.split('-');
        if (parts.length === 3) {
          const num = parseInt(parts[2], 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      }
    }
  }
  
  const nextNum = maxNum + 1;
  const paddedNum = String(nextNum).padStart(4, '0');
  return `SH-${currentYear}-${paddedNum}`;
}

exports.generateComplaintId = generateComplaintId;

// Create a new complaint (Student) - POST /api/complaints
exports.createComplaint = async (req, res) => {
  try {
    const { title, category, description, room_number, priority } = req.body;
    const student_id = req.user.id;

    if (!title || !category || !description || !room_number) {
      return res.status(400).json({ success: false, message: 'Unable to submit complaint. Missing required fields.' });
    }

    const complaint_id = await generateComplaintId();
    const image_path = req.file ? `/uploads/${req.file.filename}` : null;
    const assignedPriority = priority || 'Medium';

    // Insert complaint into database
    const result = await db.query(
      `INSERT INTO complaints (complaint_id, student_id, title, category, description, room_number, priority, image_path, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [complaint_id, student_id, title.trim(), category, description.trim(), room_number.trim(), assignedPriority, image_path]
    );

    const newId = result.insertId || result.id || (Math.floor(Math.random() * 1000) + 10);

    // Insert complaint status history record
    await db.query(
      `INSERT INTO complaint_status_history (complaint_id, status, changed_by, comment)
       VALUES (?, ?, ?, ?)`,
      [newId, 'Pending', student_id, 'Complaint submitted by student']
    );

    // Create notification for student
    await db.query(
      `INSERT INTO notifications (user_id, complaint_id, message)
       VALUES (?, ?, ?)`,
      [student_id, newId, `Your complaint ${complaint_id} has been submitted successfully.`]
    );

    const createdComplaint = {
      id: newId,
      complaint_id,
      student_id,
      title: title.trim(),
      category,
      description: description.trim(),
      room_number: room_number.trim(),
      priority: assignedPriority,
      image_path,
      status: 'Pending',
      created_at: new Date()
    };

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      complaint: createdComplaint
    });
  } catch (error) {
    console.error('Create Complaint Error:', error);
    res.status(500).json({ success: false, message: 'Unable to submit complaint' });
  }
};

// Get complaints belonging to currently logged-in student (GET /api/complaints/my)
exports.getMyComplaints = async (req, res) => {
  try {
    const student_id = req.user.id;
    let complaints = await db.query(
      `SELECT c.*, 
              u.name AS student_name, 
              u.email AS student_email 
       FROM complaints c 
       LEFT JOIN users u ON c.student_id = u.id 
       WHERE c.student_id = ? 
       ORDER BY c.id DESC`,
      [student_id]
    );

    if (Array.isArray(complaints)) {
      complaints = complaints.filter(c => c.student_id == student_id);
    } else {
      complaints = [];
    }

    res.json({
      success: true,
      count: complaints.length,
      complaints
    });
  } catch (error) {
    console.error('Get My Complaints Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch student complaints.' });
  }
};

// Get complaints list (role dependent)
exports.getComplaints = async (req, res) => {
  try {
    const { category, status, priority, search } = req.query;
    let complaints = await db.query(
      `SELECT c.*, 
              u.name AS student_name, 
              u.email AS student_email, 
              s.name AS assigned_staff_name, 
              s.phone AS assigned_staff_phone 
       FROM complaints c 
       LEFT JOIN users u ON c.student_id = u.id 
       LEFT JOIN users s ON c.assigned_staff_id = s.id 
       ORDER BY c.id DESC`
    );

    if (!Array.isArray(complaints)) {
      complaints = [];
    }

    // Filter by student if role is student
    if (req.user.role === 'student') {
      complaints = complaints.filter(c => c.student_id == req.user.id);
    }
    // Filter by assigned staff if role is staff
    else if (req.user.role === 'staff') {
      complaints = complaints.filter(c => c.assigned_staff_id == req.user.id);
    }

    // Apply URL query filters
    if (category) {
      complaints = complaints.filter(c => c.category === category);
    }
    if (status) {
      complaints = complaints.filter(c => c.status === status);
    }
    if (priority) {
      complaints = complaints.filter(c => c.priority === priority);
    }
    if (search) {
      const q = search.toLowerCase().trim();
      complaints = complaints.filter(c =>
        (c.complaint_id && c.complaint_id.toLowerCase().includes(q)) ||
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.room_number && c.room_number.toLowerCase().includes(q)) ||
        (c.student_name && c.student_name.toLowerCase().includes(q))
      );
    }

    res.json({
      success: true,
      count: complaints.length,
      complaints
    });
  } catch (error) {
    console.error('Get Complaints Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch complaints list.' });
  }
};

// Get single complaint by ID with status timeline & feedback
exports.getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    const complaints = await db.query('SELECT * FROM complaints WHERE id = ? OR complaint_id = ?', [id, id]);

    if (!complaints || complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const complaint = complaints[0];

    // Check ownership or admin/staff privileges
    if (req.user.role === 'student' && complaint.student_id != req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied to this complaint.' });
    }

    // Fetch status history timeline
    const history = await db.query(
      `SELECT h.*, u.name as changed_by_name, u.role as changed_by_role
       FROM complaint_status_history h
       JOIN users u ON h.changed_by = u.id
       WHERE h.complaint_id = ?
       ORDER BY h.id ASC`,
      [complaint.id]
    );

    // Fetch feedback if exists
    const feedbackList = await db.query('SELECT * FROM feedback WHERE complaint_id = ?', [complaint.id]);

    res.json({
      success: true,
      complaint: {
        ...complaint,
        history: history || [],
        feedback: (feedbackList && feedbackList.length > 0) ? feedbackList[0] : null
      }
    });
  } catch (error) {
    console.error('Get Complaint By Id Error:', error);
    res.status(500).json({ success: false, message: 'Error retrieving complaint details.' });
  }
};

// Get Dashboard Statistics
exports.getDashboardStats = async (req, res) => {
  try {
    let complaints = await db.query('SELECT * FROM complaints');

    if (req.user.role === 'student') {
      complaints = complaints.filter(c => c.student_id == req.user.id);
    } else if (req.user.role === 'staff') {
      complaints = complaints.filter(c => c.assigned_staff_id == req.user.id);
    }

    const total = complaints.length;
    const pending = complaints.filter(c => c.status === 'Pending').length;
    const assigned = complaints.filter(c => c.status === 'Assigned').length;
    const inProgress = complaints.filter(c => c.status === 'In Progress').length;
    const resolved = complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;

    res.json({
      success: true,
      stats: {
        total,
        pending,
        assigned,
        inProgress,
        resolved
      }
    });
  } catch (error) {
    console.error('Dashboard Stats Error:', error);
    res.status(500).json({ success: false, message: 'Failed to compute dashboard statistics.' });
  }
};

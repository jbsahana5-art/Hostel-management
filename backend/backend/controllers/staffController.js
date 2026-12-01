const db = require('../config/db');

// Get complaints assigned to logged-in maintenance staff member
exports.getAssignedComplaints = async (req, res) => {
  try {
    const complaints = await db.query('SELECT * FROM complaints WHERE assigned_staff_id = ? ORDER BY id DESC', [req.user.id]);
    res.json({
      success: true,
      count: complaints.length,
      complaints
    });
  } catch (error) {
    console.error('Get Assigned Complaints Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch assigned complaints.' });
  }
};

// Update status of complaint by Staff ('In Progress' or 'Resolved')
exports.updateStaffStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, comment } = req.body;
    const validStatuses = ['In Progress', 'Resolved'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Maintenance staff can update status to "In Progress" or "Resolved".' });
    }

    const complaints = await db.query('SELECT * FROM complaints WHERE id = ?', [id]);
    if (complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const complaint = complaints[0];

    if (complaint.assigned_staff_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You are not assigned to this complaint.' });
    }

    await db.query(`UPDATE complaints SET status = ?, updated_at = NOW() WHERE id = ?`, [status, id]);

    const defaultComment = status === 'In Progress' 
      ? 'Staff accepted complaint and started repair work.' 
      : 'Maintenance work completed and verified.';

    const statusComment = comment ? comment.trim() : defaultComment;

    // Log history
    await db.query(
      `INSERT INTO complaint_status_history (complaint_id, status, changed_by, comment) VALUES (?, ?, ?, ?)`,
      [id, status, req.user.id, statusComment]
    );

    // Notify Student
    const notifMsg = status === 'Resolved'
      ? `Great news! Your complaint ${complaint.complaint_id} has been marked as Resolved by maintenance staff.`
      : `Your complaint ${complaint.complaint_id} is now In Progress by maintenance staff.`;

    await db.query(
      `INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)`,
      [complaint.student_id, id, notifMsg]
    );

    res.json({
      success: true,
      message: `Complaint status updated to ${status}`,
      status
    });
  } catch (error) {
    console.error('Update Staff Status Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update complaint status.' });
  }
};

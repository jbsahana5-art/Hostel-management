const db = require('../config/db');

// Submit Feedback for a Resolved Complaint (Student)
exports.submitFeedback = async (req, res) => {
  try {
    const { complaint_id, rating, comment } = req.body;
    const student_id = req.user.id;

    if (!complaint_id || !rating) {
      return res.status(400).json({ success: false, message: 'Please provide complaint ID and rating (1-5).' });
    }

    const numRating = parseInt(rating, 10);
    if (isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5.' });
    }

    const complaints = await db.query('SELECT * FROM complaints WHERE id = ? OR complaint_id = ?', [complaint_id, complaint_id]);
    if (complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const complaint = complaints[0];

    if (complaint.student_id != student_id) {
      return res.status(403).json({ success: false, message: 'You can only submit feedback for your own complaints.' });
    }

    if (complaint.status !== 'Resolved' && complaint.status !== 'Closed') {
      return res.status(400).json({ success: false, message: 'Feedback can only be submitted for Resolved complaints.' });
    }

    // Check if feedback already exists
    const existingFeedback = await db.query('SELECT * FROM feedback WHERE complaint_id = ?', [complaint.id]);
    if (existingFeedback.length > 0) {
      return res.status(400).json({ success: false, message: 'Feedback has already been submitted for this complaint.' });
    }

    // Insert feedback
    const result = await db.query(
      `INSERT INTO feedback (complaint_id, student_id, rating, comment) VALUES (?, ?, ?, ?)`,
      [complaint.id, student_id, numRating, comment ? comment.trim() : '']
    );

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      feedback: {
        id: result.insertId,
        complaint_id: complaint.id,
        rating: numRating,
        comment: comment ? comment.trim() : '',
        created_at: new Date()
      }
    });
  } catch (error) {
    console.error('Submit Feedback Error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit feedback.' });
  }
};

// Get feedback for a complaint
exports.getFeedbackByComplaintId = async (req, res) => {
  try {
    const { complaintId } = req.params;
    const feedbackList = await db.query('SELECT * FROM feedback WHERE complaint_id = ?', [complaintId]);

    res.json({
      success: true,
      feedback: feedbackList.length > 0 ? feedbackList[0] : null
    });
  } catch (error) {
    console.error('Get Feedback Error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch feedback.' });
  }
};

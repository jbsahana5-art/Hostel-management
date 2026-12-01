const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

let pool = null;
let useMemoryFallback = false;

// In-memory database backup store if MySQL is offline or not installed
const inMemoryDb = {
  users: [
    { id: 1, name: 'Rahul Sharma', email: 'student@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543210', preferred_language: 'en', created_at: new Date('2026-07-20') },
    { id: 2, name: 'Darshan Kuppasagoudar', email: 'admin@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'admin', phone: '+91 9876543211', preferred_language: 'en', created_at: new Date('2026-07-20') },
    { id: 3, name: 'Ramesh Kumar (Electrical)', email: 'staff@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'staff', phone: '+91 9876543212', preferred_language: 'kn', created_at: new Date('2026-07-20') },
    { id: 4, name: 'Suresh Gowda (Plumbing)', email: 'staff2@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'staff', phone: '+91 9876543213', preferred_language: 'kn', created_at: new Date('2026-07-20') },
    { id: 5, name: 'Anu Kurian', email: 'student2@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543214', preferred_language: 'ml', created_at: new Date('2026-07-21') },
    { id: 6, name: 'Arjun Nair', email: 'arjun@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543215', preferred_language: 'en', created_at: new Date('2026-07-22') },
    { id: 7, name: 'Mohammed Sameer', email: 'sameer@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543216', preferred_language: 'en', created_at: new Date('2026-07-23') },
    { id: 8, name: 'Kiran Kumar', email: 'kiran@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543217', preferred_language: 'kn', created_at: new Date('2026-07-24') },
    { id: 9, name: 'Anjali Patil', email: 'anjali@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543218', preferred_language: 'mr', created_at: new Date('2026-07-25') },
    { id: 10, name: 'Vikram Singh', email: 'vikram@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543219', preferred_language: 'hi', created_at: new Date('2026-07-25') },
    { id: 11, name: 'Priya Deshmukh', email: 'priya@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543220', preferred_language: 'mr', created_at: new Date('2026-07-26') },
    { id: 12, name: 'Rohan Reddy', email: 'rohan@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543221', preferred_language: 'te', created_at: new Date('2026-07-26') },
    { id: 13, name: 'Sneha Rao', email: 'sneha@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543222', preferred_language: 'kn', created_at: new Date('2026-07-27') },
    { id: 14, name: 'Aditya Verma', email: 'aditya@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543223', preferred_language: 'hi', created_at: new Date('2026-07-27') },
    { id: 15, name: 'Deepa Joshi', email: 'deepa@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543224', preferred_language: 'gu', created_at: new Date('2026-07-28') },
    { id: 16, name: 'Karthik Subrahmanyam', email: 'karthik@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543225', preferred_language: 'ta', created_at: new Date('2026-07-28') },
    { id: 17, name: 'Divya Hegde', email: 'divya@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543226', preferred_language: 'kn', created_at: new Date('2026-07-29') },
    { id: 18, name: 'Manoj Kumar', email: 'manoj@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543227', preferred_language: 'te', created_at: new Date('2026-07-29') },
    { id: 19, name: 'Meera Krishnan', email: 'meera@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543228', preferred_language: 'ml', created_at: new Date('2026-07-30') },
    { id: 20, name: 'Nithin Raj', email: 'nithin@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543229', preferred_language: 'ta', created_at: new Date('2026-07-30') },
    { id: 21, name: 'Pooja Bhat', email: 'pooja@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543230', preferred_language: 'kn', created_at: new Date('2026-07-31') },
    { id: 22, name: 'Rajesh Shetty', email: 'rajesh@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543231', preferred_language: 'kn', created_at: new Date('2026-07-31') },
    { id: 23, name: 'Sangeetha Pillai', email: 'sangeetha@sahaya.com', password: '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', role: 'student', phone: '+91 9876543232', preferred_language: 'ml', created_at: new Date('2026-08-01') }
  ],
  students: [
    { id: 1, user_id: 1, student_id: 'STU001', room_number: '304-B', hostel_name: 'Kaveri Hostel Block A', course: 'B.Tech Computer Science', year: '3rd Year' },
    { id: 2, user_id: 6, student_id: 'STU002', room_number: '205-A', hostel_name: 'Kaveri Hostel Block A', course: 'B.Tech Mechanical', year: '2nd Year' },
    { id: 3, user_id: 7, student_id: 'STU003', room_number: '401-C', hostel_name: 'Brahmaputra Hostel', course: 'B.Tech Civil', year: '4th Year' },
    { id: 4, user_id: 8, student_id: 'STU004', room_number: '102-A', hostel_name: 'Kaveri Hostel Block B', course: 'B.Tech Electrical', year: '1st Year' },
    { id: 5, user_id: 5, student_id: 'STU005', room_number: '112-A', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Electronics', year: '2nd Year' },
    { id: 6, user_id: 9, student_id: 'STU006', room_number: '210-B', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech IT', year: '3rd Year' },
    { id: 7, user_id: 10, student_id: 'STU007', room_number: '301-A', hostel_name: 'Kaveri Hostel Block A', course: 'B.Tech Computer Science', year: '4th Year' },
    { id: 8, user_id: 11, student_id: 'STU008', room_number: '105-B', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Biotechnology', year: '2nd Year' },
    { id: 9, user_id: 12, student_id: 'STU009', room_number: '405-A', hostel_name: 'Brahmaputra Hostel', course: 'B.Tech Electrical', year: '3rd Year' },
    { id: 10, user_id: 13, student_id: 'STU010', room_number: '202-C', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Mechanical', year: '1st Year' },
    { id: 11, user_id: 14, student_id: 'STU011', room_number: '312-B', hostel_name: 'Kaveri Hostel Block B', course: 'B.Tech Civil', year: '2nd Year' },
    { id: 12, user_id: 15, student_id: 'STU012', room_number: '108-A', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Chemical', year: '3rd Year' },
    { id: 13, user_id: 16, student_id: 'STU013', room_number: '502-A', hostel_name: 'Brahmaputra Hostel', course: 'B.Tech Computer Science', year: '4th Year' },
    { id: 14, user_id: 17, student_id: 'STU014', room_number: '215-C', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Electronics', year: '1st Year' },
    { id: 15, user_id: 18, student_id: 'STU015', room_number: '410-B', hostel_name: 'Kaveri Hostel Block A', course: 'B.Tech Mechanical', year: '3rd Year' },
    { id: 16, user_id: 19, student_id: 'STU016', room_number: '118-A', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech IT', year: '2nd Year' },
    { id: 17, user_id: 20, student_id: 'STU017', room_number: '308-C', hostel_name: 'Brahmaputra Hostel', course: 'B.Tech Civil', year: '1st Year' },
    { id: 18, user_id: 21, student_id: 'STU018', room_number: '220-B', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Biotechnology', year: '4th Year' },
    { id: 19, user_id: 22, student_id: 'STU019', room_number: '104-A', hostel_name: 'Kaveri Hostel Block B', course: 'B.Tech Electrical', year: '2nd Year' },
    { id: 20, user_id: 23, student_id: 'STU020', room_number: '315-A', hostel_name: 'Narmada Girls Hostel', course: 'B.Tech Computer Science', year: '3rd Year' }
  ],
  maintenance_staff: [
    { id: 1, user_id: 3, department: 'Electrical & Electronics', phone: '+91 9876543212' },
    { id: 2, user_id: 4, department: 'Plumbing & Water Supply', phone: '+91 9876543213' }
  ],
  complaints: [
    {
      id: 1,
      complaint_id: 'SH-2026-0001',
      student_id: 1,
      title: 'Ceiling Fan Not Working & Making Noise',
      category: 'Electricity',
      description: 'The ceiling fan in room 304-B has stopped rotating and emits a buzzing noise when switched on.',
      room_number: '304-B',
      priority: 'High',
      image_path: null,
      status: 'In Progress',
      assigned_staff_id: 3,
      created_at: new Date('2026-07-25T10:30:00'),
      updated_at: new Date('2026-07-25T12:15:00')
    },
    {
      id: 2,
      complaint_id: 'SH-2026-0002',
      student_id: 1,
      title: 'Water leakage in bathroom tap',
      category: 'Water Supply',
      description: 'Continuous water leakage from the sink faucet causing water wastage in room 304-B.',
      room_number: '304-B',
      priority: 'Medium',
      image_path: null,
      status: 'Pending',
      assigned_staff_id: null,
      created_at: new Date('2026-07-26T14:15:00'),
      updated_at: new Date('2026-07-26T14:15:00')
    },
    {
      id: 3,
      complaint_id: 'SH-2026-0003',
      student_id: 6,
      title: 'Study Table Light Sparking',
      category: 'Electricity',
      description: 'Desk lamp socket in room 205-A sparks whenever plugged in.',
      room_number: '205-A',
      priority: 'Urgent',
      image_path: null,
      status: 'In Progress',
      assigned_staff_id: 3,
      created_at: new Date('2026-07-27T09:00:00'),
      updated_at: new Date('2026-07-27T10:00:00')
    },
    {
      id: 4,
      complaint_id: 'SH-2026-0004',
      student_id: 5,
      title: 'Wi-Fi router disconnected on 1st Floor',
      category: 'Wi-Fi / Internet',
      description: 'Internet is unreachable on the entire west wing of 1st floor since morning.',
      room_number: '112-A',
      priority: 'Urgent',
      image_path: null,
      status: 'Resolved',
      assigned_staff_id: 3,
      created_at: new Date('2026-07-24T09:00:00'),
      updated_at: new Date('2026-07-24T11:30:00')
    }
  ],
  complaint_status_history: [
    { id: 1, complaint_id: 1, status: 'Pending', changed_by: 1, comment: 'Complaint submitted by student', created_at: new Date('2026-07-25T10:30:00') },
    { id: 2, complaint_id: 1, status: 'Assigned', changed_by: 2, comment: 'Assigned to Ramesh Kumar by Warden Darshan', created_at: new Date('2026-07-25T11:00:00') },
    { id: 3, complaint_id: 1, status: 'In Progress', changed_by: 3, comment: 'Inspecting fan motor and capacitor replacement', created_at: new Date('2026-07-25T12:15:00') },
    { id: 4, complaint_id: 2, status: 'Pending', changed_by: 1, comment: 'Complaint submitted by student', created_at: new Date('2026-07-26T14:15:00') },
    { id: 5, complaint_id: 3, status: 'Pending', changed_by: 6, comment: 'Complaint submitted by Arjun Nair', created_at: new Date('2026-07-27T09:00:00') },
    { id: 6, complaint_id: 3, status: 'In Progress', changed_by: 3, comment: 'Electrical socket check by Ramesh Kumar', created_at: new Date('2026-07-27T10:00:00') },
    { id: 7, complaint_id: 4, status: 'Pending', changed_by: 5, comment: 'Complaint submitted by student', created_at: new Date('2026-07-24T09:00:00') },
    { id: 8, complaint_id: 4, status: 'Resolved', changed_by: 3, comment: 'Router rebooted, patch cable replaced. Signal verified.', created_at: new Date('2026-07-24T11:30:00') }
  ],
  notifications: [
    { id: 1, user_id: 1, complaint_id: 1, message: 'Your complaint SH-2026-0001 status changed to In Progress', is_read: 0, created_at: new Date('2026-07-25T12:15:00') },
    { id: 2, user_id: 6, complaint_id: 3, message: 'Your complaint SH-2026-0003 has been assigned to Ramesh Kumar.', is_read: 0, created_at: new Date('2026-07-27T10:00:00') }
  ],
  feedback: [
    { id: 1, complaint_id: 4, student_id: 5, rating: 5, comment: 'Fixed very quickly! Internet is fast now. Thank you Ramesh sir.', created_at: new Date('2026-07-24T12:00:00') }
  ]
};

async function initDbPool() {
  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sahaya_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    
    // Quick test query
    const connection = await pool.getConnection();
    console.log('✅ Connected to MySQL Database (sahaya_db)');
    connection.release();
  } catch (error) {
    console.warn('⚠️ MySQL connection failed:', error.message);
    console.warn('🔄 SAHAYA server will run with built-in high performance memory DB backup engine.');
    useMemoryFallback = true;
  }
}

initDbPool();

// Generic query executor helper
async function query(sql, params = []) {
  if (!useMemoryFallback && pool) {
    try {
      const [rows] = await pool.execute(sql, params);
      return rows;
    } catch (err) {
      console.warn('MySQL Query Error, switching/retrying with fallback handler:', err.message);
    }
  }

  // Fallback simulator for basic SQL operations
  const sqlUpper = sql.trim().toUpperCase();
  
  if (sqlUpper.startsWith('SELECT')) {
    if (sql.includes('FROM users') && (sql.includes('WHERE u.id = ?') || sql.includes('WHERE id = ?') || sql.includes("role = 'student'") || sql.includes("ROLE = 'STUDENT'"))) {
      let matchedUsers = [...inMemoryDb.users];

      if (sql.includes("role = 'student'") || sql.includes("ROLE = 'STUDENT'")) {
        matchedUsers = matchedUsers.filter(u => u.role === 'student');
      }

      if ((sql.includes('WHERE u.id = ?') || sql.includes('WHERE id = ?')) && params.length > 0) {
        matchedUsers = matchedUsers.filter(u => u.id == params[0]);
      }

      let results = matchedUsers.map(u => {
        const s = inMemoryDb.students.find(stu => stu.user_id == u.id) || {};
        return {
          ...u,
          user_id: u.id,
          student_id: s.student_id || `STU-2024-${100 + u.id}`,
          room_number: s.room_number || '304-B',
          hostel_name: s.hostel_name || 'Kaveri Hostel Block A',
          course: s.course || 'B.Tech Computer Science',
          year: s.year || '3rd Year'
        };
      });

      return results;
    }
    if (sql.includes('FROM users WHERE email = ?')) {
      const user = inMemoryDb.users.find(u => u.email === params[0]);
      return user ? [user] : [];
    }
    if (sql.includes('FROM users WHERE role = ?')) {
      return inMemoryDb.users.filter(u => u.role === params[0]);
    }
    if (sql.includes('FROM students WHERE user_id = ?')) {
      const student = inMemoryDb.students.find(s => s.user_id == params[0]);
      return student ? [student] : [];
    }
    if (sql.includes('FROM maintenance_staff WHERE user_id = ?')) {
      const ms = inMemoryDb.maintenance_staff.find(s => s.user_id == params[0]);
      if (ms) {
        const u = inMemoryDb.users.find(usr => usr.id === ms.user_id);
        return [{ ...ms, name: u ? u.name : 'Staff Member', email: u ? u.email : '' }];
      }
      return [];
    }
    if (sql.includes('FROM maintenance_staff')) {
      return inMemoryDb.maintenance_staff.map(ms => {
        const u = inMemoryDb.users.find(usr => usr.id === ms.user_id);
        return { ...ms, name: u ? u.name : 'Staff Member', email: u ? u.email : '' };
      });
    }
    if (sql.includes('FROM complaints')) {
      let results = inMemoryDb.complaints.map(c => {
        const studentUser = inMemoryDb.users.find(u => u.id == c.student_id);
        const staffUser = c.assigned_staff_id ? inMemoryDb.users.find(u => u.id == c.assigned_staff_id) : null;
        const feedback = inMemoryDb.feedback.find(f => f.complaint_id == c.id);
        return {
          ...c,
          student_name: studentUser ? studentUser.name : 'Unknown Student',
          student_email: studentUser ? studentUser.email : '',
          assigned_staff_name: staffUser ? staffUser.name : null,
          assigned_staff_phone: staffUser ? staffUser.phone : null,
          feedback_rating: feedback ? feedback.rating : null,
          feedback_comment: feedback ? feedback.comment : null
        };
      });

      // Filter by parameters if present
      if (sql.includes('WHERE id = ? OR complaint_id = ?') && params.length >= 2) {
        results = results.filter(c => c.id == params[0] || c.complaint_id == params[1]);
      } else if (sql.includes('WHERE id = ?') && params.length >= 1) {
        results = results.filter(c => c.id == params[0]);
      } else if ((sql.includes('WHERE student_id = ?') || sql.includes('WHERE c.student_id = ?')) && params.length >= 1) {
        results = results.filter(c => c.student_id == params[0]);
      } else if ((sql.includes('WHERE assigned_staff_id = ?') || sql.includes('WHERE c.assigned_staff_id = ?')) && params.length >= 1) {
        results = results.filter(c => c.assigned_staff_id == params[0]);
      }

      // Handle ORDER BY id DESC
      if (sqlUpper.includes('ORDER BY ID DESC') || sqlUpper.includes('ORDER BY C.ID DESC')) {
        results.sort((a, b) => b.id - a.id);
      }

      // Handle LIMIT 1
      if (sqlUpper.includes('LIMIT 1')) {
        results = results.slice(0, 1);
      }

      return results;
    }
    if (sql.includes('FROM complaint_status_history')) {
      let history = [...inMemoryDb.complaint_status_history];
      if (params.length > 0) {
        history = history.filter(h => h.complaint_id == params[0]);
      }
      return history.map(h => {
        const u = inMemoryDb.users.find(usr => usr.id == h.changed_by);
        return { ...h, changed_by_name: u ? u.name : 'System', role: u ? u.role : 'admin' };
      });
    }
    if (sql.includes('FROM notifications')) {
      let notifs = [...inMemoryDb.notifications];
      if (params.length > 0) {
        notifs = notifs.filter(n => n.user_id == params[0]);
      }
      return notifs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    if (sql.includes('FROM feedback')) {
      let fbs = [...inMemoryDb.feedback];
      if (params.length > 0) {
        fbs = fbs.filter(f => f.complaint_id == params[0]);
      }
      return fbs;
    }
  }

  if (sqlUpper.startsWith('INSERT INTO USERS')) {
    const id = inMemoryDb.users.length > 0 ? Math.max(...inMemoryDb.users.map(u => u.id)) + 1 : 1;
    const newUser = { id, name: params[0], email: params[1], password: params[2], role: params[3], phone: params[4], preferred_language: params[5] || 'en', created_at: new Date() };
    inMemoryDb.users.push(newUser);
    return { insertId: id };
  }

  if (sqlUpper.startsWith('INSERT INTO STUDENTS')) {
    const id = inMemoryDb.students.length > 0 ? Math.max(...inMemoryDb.students.map(s => s.id)) + 1 : 1;
    const newStudent = { id, user_id: params[0], student_id: params[1], room_number: params[2], hostel_name: params[3], course: params[4], year: params[5] };
    inMemoryDb.students.push(newStudent);
    return { insertId: id };
  }

  if (sqlUpper.startsWith('INSERT INTO COMPLAINTS')) {
    const id = inMemoryDb.complaints.length > 0 ? Math.max(...inMemoryDb.complaints.map(c => c.id)) + 1 : 1;
    const newComplaint = {
      id,
      complaint_id: params[0],
      student_id: params[1],
      title: params[2],
      category: params[3],
      description: params[4],
      room_number: params[5],
      priority: params[6],
      image_path: params[7],
      status: 'Pending',
      assigned_staff_id: null,
      created_at: new Date(),
      updated_at: new Date()
    };
    inMemoryDb.complaints.push(newComplaint);
    return { insertId: id };
  }

  if (sqlUpper.startsWith('INSERT INTO COMPLAINT_STATUS_HISTORY')) {
    const id = inMemoryDb.complaint_status_history.length > 0 ? Math.max(...inMemoryDb.complaint_status_history.map(h => h.id)) + 1 : 1;
    const newHistory = { id, complaint_id: params[0], status: params[1], changed_by: params[2], comment: params[3], created_at: new Date() };
    inMemoryDb.complaint_status_history.push(newHistory);
    return { insertId: id };
  }

  if (sqlUpper.startsWith('INSERT INTO NOTIFICATIONS')) {
    const id = inMemoryDb.notifications.length > 0 ? Math.max(...inMemoryDb.notifications.map(n => n.id)) + 1 : 1;
    const newNotif = { id, user_id: params[0], complaint_id: params[1], message: params[2], is_read: 0, created_at: new Date() };
    inMemoryDb.notifications.push(newNotif);
    return { insertId: id };
  }

  if (sqlUpper.startsWith('INSERT INTO FEEDBACK')) {
    const id = inMemoryDb.feedback.length > 0 ? Math.max(...inMemoryDb.feedback.map(f => f.id)) + 1 : 1;
    const newFb = { id, complaint_id: params[0], student_id: params[1], rating: params[2], comment: params[3], created_at: new Date() };
    inMemoryDb.feedback.push(newFb);
    return { insertId: id };
  }

  if (sqlUpper.startsWith('UPDATE USERS SET PREFERRED_LANGUAGE')) {
    const user = inMemoryDb.users.find(u => u.id == params[1]);
    if (user) user.preferred_language = params[0];
    return { affectedRows: 1 };
  }

  if (sqlUpper.startsWith('UPDATE COMPLAINTS SET ASSIGNED_STAFF_ID')) {
    const targetId = params.length > 2 ? params[2] : params[1];
    const complaint = inMemoryDb.complaints.find(c => c.id == targetId);
    if (complaint) {
      complaint.assigned_staff_id = params[0];
      complaint.status = 'Assigned';
      complaint.updated_at = new Date();
    }
    return { affectedRows: 1 };
  }

  if (sqlUpper.startsWith('UPDATE COMPLAINTS SET STATUS')) {
    const complaint = inMemoryDb.complaints.find(c => c.id == params[1]);
    if (complaint) {
      complaint.status = params[0];
      complaint.updated_at = new Date();
    }
    return { affectedRows: 1 };
  }

  if (sqlUpper.startsWith('UPDATE COMPLAINTS SET PRIORITY')) {
    const complaint = inMemoryDb.complaints.find(c => c.id == params[1]);
    if (complaint) {
      complaint.priority = params[0];
      complaint.updated_at = new Date();
    }
    return { affectedRows: 1 };
  }

  if (sqlUpper.startsWith('UPDATE NOTIFICATIONS SET IS_READ = 1')) {
    if (sql.includes('WHERE id = ?')) {
      const notif = inMemoryDb.notifications.find(n => n.id == params[0]);
      if (notif) notif.is_read = 1;
    } else if (sql.includes('WHERE user_id = ?')) {
      inMemoryDb.notifications.forEach(n => {
        if (n.user_id == params[0]) n.is_read = 1;
      });
    }
    return { affectedRows: 1 };
  }

  return [];
}

module.exports = {
  query,
  inMemoryDb
};

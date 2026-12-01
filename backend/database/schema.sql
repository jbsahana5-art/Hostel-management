-- ========================================================
-- SAHAYA: Multilingual Hostel Complaint Management System
-- Database Schema SQL Script (MySQL)
-- ========================================================

CREATE DATABASE IF NOT EXISTS `sahaya_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `sahaya_db`;

-- Drop tables if exists (in reverse foreign key order)
DROP TABLE IF EXISTS `feedback`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `complaint_status_history`;
DROP TABLE IF EXISTS `complaints`;
DROP TABLE IF EXISTS `maintenance_staff`;
DROP TABLE IF EXISTS `students`;
DROP TABLE IF EXISTS `users`;

-- 1. USERS TABLE
CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('student', 'admin', 'staff') NOT NULL DEFAULT 'student',
  `phone` VARCHAR(20) DEFAULT NULL,
  `preferred_language` VARCHAR(10) NOT NULL DEFAULT 'en',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. STUDENTS TABLE
CREATE TABLE `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `student_id` VARCHAR(50) NOT NULL UNIQUE,
  `room_number` VARCHAR(20) NOT NULL,
  `hostel_name` VARCHAR(100) NOT NULL DEFAULT 'Kaveri Hostel',
  `course` VARCHAR(100) DEFAULT 'B.Tech CS',
  `year` VARCHAR(20) DEFAULT '3rd Year',
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. MAINTENANCE STAFF TABLE
CREATE TABLE `maintenance_staff` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `department` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(20) DEFAULT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. COMPLAINTS TABLE
CREATE TABLE `complaints` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `complaint_id` VARCHAR(50) NOT NULL UNIQUE,
  `student_id` INT NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `category` ENUM('Room Maintenance', 'Electricity', 'Water Supply', 'Cleaning', 'Wi-Fi / Internet', 'Furniture', 'Other') NOT NULL,
  `description` TEXT NOT NULL,
  `room_number` VARCHAR(20) NOT NULL,
  `priority` ENUM('Low', 'Medium', 'High', 'Urgent') NOT NULL DEFAULT 'Medium',
  `image_path` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed') NOT NULL DEFAULT 'Pending',
  `assigned_staff_id` INT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`assigned_staff_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. COMPLAINT STATUS HISTORY TABLE
CREATE TABLE `complaint_status_history` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `complaint_id` INT NOT NULL,
  `status` ENUM('Pending', 'Assigned', 'In Progress', 'Resolved', 'Closed') NOT NULL,
  `changed_by` INT NOT NULL,
  `comment` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. NOTIFICATIONS TABLE
CREATE TABLE `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `complaint_id` INT DEFAULT NULL,
  `message` VARCHAR(255) NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. FEEDBACK TABLE
CREATE TABLE `feedback` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `complaint_id` INT NOT NULL UNIQUE,
  `student_id` INT NOT NULL,
  `rating` INT NOT NULL CHECK (`rating` BETWEEN 1 AND 5),
  `comment` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`complaint_id`) REFERENCES `complaints`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- SAMPLE SEED DATA
-- Default Passwords: 'password123' (bcrypt hashed)
-- ========================================================

-- Seed Users
-- Passwords below correspond to bcrypt hash for 'password123'
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `phone`, `preferred_language`) VALUES
(1, 'Rahul Sharma', 'student@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543210', 'en'),
(2, 'Darshan Kuppasagoudar', 'admin@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'admin', '+91 9876543211', 'en'),
(3, 'Ramesh Kumar (Electrical)', 'staff@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'staff', '+91 9876543212', 'kn'),
(4, 'Suresh Gowda (Plumbing)', 'staff2@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'staff', '+91 9876543213', 'kn'),
(5, 'Anu Kurian', 'student2@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543214', 'ml'),
(6, 'Arjun Nair', 'arjun@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543215', 'en'),
(7, 'Mohammed Sameer', 'sameer@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543216', 'en'),
(8, 'Kiran Kumar', 'kiran@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543217', 'kn'),
(9, 'Anjali Patil', 'anjali@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543218', 'mr'),
(10, 'Vikram Singh', 'vikram@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543219', 'hi'),
(11, 'Priya Deshmukh', 'priya@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543220', 'mr'),
(12, 'Rohan Reddy', 'rohan@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543221', 'te'),
(13, 'Sneha Rao', 'sneha@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543222', 'kn'),
(14, 'Aditya Verma', 'aditya@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543223', 'hi'),
(15, 'Deepa Joshi', 'deepa@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543224', 'gu'),
(16, 'Karthik Subrahmanyam', 'karthik@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543225', 'ta'),
(17, 'Divya Hegde', 'divya@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543226', 'kn'),
(18, 'Manoj Kumar', 'manoj@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543227', 'te'),
(19, 'Meera Krishnan', 'meera@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543228', 'ml'),
(20, 'Nithin Raj', 'nithin@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543229', 'ta'),
(21, 'Pooja Bhat', 'pooja@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543230', 'kn'),
(22, 'Rajesh Shetty', 'rajesh@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543231', 'kn'),
(23, 'Sangeetha Pillai', 'sangeetha@sahaya.com', '$2a$10$wT8dGq37kU1tXyV6z5oWMeC7kE/M11C5QW0J5Vq8sB1FvG7.V9zG6', 'student', '+91 9876543232', 'ml');

-- Seed Students
INSERT INTO `students` (`id`, `user_id`, `student_id`, `room_number`, `hostel_name`, `course`, `year`) VALUES
(1, 1, 'STU001', '304-B', 'Kaveri Hostel Block A', 'B.Tech Computer Science', '3rd Year'),
(2, 6, 'STU002', '205-A', 'Kaveri Hostel Block A', 'B.Tech Mechanical', '2nd Year'),
(3, 7, 'STU003', '401-C', 'Brahmaputra Hostel', 'B.Tech Civil', '4th Year'),
(4, 8, 'STU004', '102-A', 'Kaveri Hostel Block B', 'B.Tech Electrical', '1st Year'),
(5, 5, 'STU005', '112-A', 'Narmada Girls Hostel', 'B.Tech Electronics', '2nd Year'),
(6, 9, 'STU006', '210-B', 'Narmada Girls Hostel', 'B.Tech IT', '3rd Year'),
(7, 10, 'STU007', '301-A', 'Kaveri Hostel Block A', 'B.Tech Computer Science', '4th Year'),
(8, 11, 'STU008', '105-B', 'Narmada Girls Hostel', 'B.Tech Biotechnology', '2nd Year'),
(9, 12, 'STU009', '405-A', 'Brahmaputra Hostel', 'B.Tech Electrical', '3rd Year'),
(10, 13, 'STU010', '202-C', 'Narmada Girls Hostel', 'B.Tech Mechanical', '1st Year'),
(11, 14, 'STU011', '312-B', 'Kaveri Hostel Block B', 'B.Tech Civil', '2nd Year'),
(12, 15, 'STU012', '108-A', 'Narmada Girls Hostel', 'B.Tech Chemical', '3rd Year'),
(13, 16, 'STU013', '502-A', 'Brahmaputra Hostel', 'B.Tech Computer Science', '4th Year'),
(14, 17, 'STU014', '215-C', 'Narmada Girls Hostel', 'B.Tech Electronics', '1st Year'),
(15, 18, 'STU015', '410-B', 'Kaveri Hostel Block A', 'B.Tech Mechanical', '3rd Year'),
(16, 19, 'STU016', '118-A', 'Narmada Girls Hostel', 'B.Tech IT', '2nd Year'),
(17, 20, 'STU017', '308-C', 'Brahmaputra Hostel', 'B.Tech Civil', '1st Year'),
(18, 21, 'STU018', '220-B', 'Narmada Girls Hostel', 'B.Tech Biotechnology', '4th Year'),
(19, 22, 'STU019', '104-A', 'Kaveri Hostel Block B', 'B.Tech Electrical', '2nd Year'),
(20, 23, 'STU020', '315-A', 'Narmada Girls Hostel', 'B.Tech Computer Science', '3rd Year');

-- Seed Staff
INSERT INTO `maintenance_staff` (`id`, `user_id`, `department`, `phone`) VALUES
(1, 3, 'Electrical & Electronics', '+91 9876543212'),
(2, 4, 'Plumbing & Water Supply', '+91 9876543213');

-- Seed Complaints
INSERT INTO `complaints` (`id`, `complaint_id`, `student_id`, `title`, `category`, `description`, `room_number`, `priority`, `status`, `assigned_staff_id`, `created_at`) VALUES
(1, 'SH-2026-0001', 1, 'Ceiling Fan Not Working & Making Noise', 'Electricity', 'The ceiling fan in room 304-B has stopped rotating and emits a buzzing noise when switched on.', '304-B', 'High', 'In Progress', 3, '2026-07-25 10:30:00'),
(2, 'SH-2026-0002', 1, 'Water leakage in bathroom tap', 'Water Supply', 'Continuous water leakage from the sink faucet causing water wastage.', '304-B', 'Medium', 'Pending', NULL, '2026-07-26 14:15:00'),
(3, 'SH-2026-0003', 6, 'Study Table Light Sparking', 'Electricity', 'Desk lamp socket in room 205-A sparks whenever plugged in.', '205-A', 'Urgent', 'In Progress', 3, '2026-07-27 09:00:00'),
(4, 'SH-2026-0004', 5, 'Wi-Fi router disconnected on 1st Floor', 'Wi-Fi / Internet', 'Internet is unreachable on the entire west wing of 1st floor since morning.', '112-A', 'Urgent', 'Resolved', 3, '2026-07-24 09:00:00');

-- Seed Complaint Status History
INSERT INTO `complaint_status_history` (`id`, `complaint_id`, `status`, `changed_by`, `comment`, `created_at`) VALUES
(1, 1, 'Pending', 1, 'Complaint submitted by student', '2026-07-25 10:30:00'),
(2, 1, 'Assigned', 2, 'Assigned to Ramesh Kumar by Warden Darshan', '2026-07-25 11:00:00'),
(3, 1, 'In Progress', 3, 'Inspecting fan motor and capacitor replacement', '2026-07-25 12:15:00'),
(4, 2, 'Pending', 1, 'Complaint submitted by student', '2026-07-26 14:15:00'),
(5, 3, 'Pending', 6, 'Complaint submitted by Arjun Nair', '2026-07-27 09:00:00'),
(6, 3, 'In Progress', 3, 'Electrical socket check by Ramesh Kumar', '2026-07-27 10:00:00'),
(7, 4, 'Pending', 5, 'Complaint submitted by student', '2026-07-24 09:00:00'),
(8, 4, 'Resolved', 3, 'Router rebooted, patch cable replaced. Signal verified.', '2026-07-24 11:30:00');

-- Seed Notifications
INSERT INTO `notifications` (`id`, `user_id`, `complaint_id`, `message`, `is_read`, `created_at`) VALUES
(1, 1, 1, 'Your complaint SH-2026-0001 status changed to In Progress', 0, '2026-07-25 12:15:00'),
(2, 6, 3, 'Your complaint SH-2026-0003 has been assigned to Ramesh Kumar.', 0, '2026-07-27 10:00:00');

-- Seed Feedback
INSERT INTO `feedback` (`id`, `complaint_id`, `student_id`, `rating`, `comment`, `created_at`) VALUES
(1, 4, 5, 5, 'Fixed very quickly! Internet is fast now. Thank you Ramesh sir.', '2026-07-24 12:00:00');

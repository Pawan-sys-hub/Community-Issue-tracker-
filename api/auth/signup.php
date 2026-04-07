<?php
/**
 * User Signup API
 * Creates new user account
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Method not allowed');
}

// Get posted data
$data = json_decode(file_get_contents("php://input"), true);

// Validate required fields
if (empty($data['full_name']) || empty($data['email']) || empty($data['password'])) {
    sendResponse(false, 'Please provide all required fields');
}

// Validate email
if (!isValidEmail($data['email'])) {
    sendResponse(false, 'Invalid email format');
}

// Validate password strength
if (strlen($data['password']) < 6) {
    sendResponse(false, 'Password must be at least 6 characters long');
}

// Connect to database
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    sendResponse(false, 'Database connection failed');
}

try {
    // Check if email already exists
    $query = "SELECT id FROM users WHERE email = :email";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $data['email']);
    $stmt->execute();
    
    if ($stmt->rowCount() > 0) {
        sendResponse(false, 'Email already registered');
    }
    
    // Hash password
    $hashed_password = password_hash($data['password'], PASSWORD_DEFAULT);
    
    // Insert new user
    $query = "INSERT INTO users (full_name, email, password, phone, role) 
              VALUES (:full_name, :email, :password, :phone, 'user')";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':full_name', $data['full_name']);
    $stmt->bindParam(':email', $data['email']);
    $stmt->bindParam(':password', $hashed_password);
    $phone = $data['phone'] ?? null;
    $stmt->bindParam(':phone', $phone);
    
    if ($stmt->execute()) {
        $user_id = $db->lastInsertId();
        
        // Log activity
        logActivity($db, $user_id, 'user_signup', 'user', $user_id, 'New user registered');
        
        sendResponse(true, 'Registration successful', array('user_id' => $user_id));
    } else {
        sendResponse(false, 'Registration failed');
    }
    
} catch(PDOException $e) {
    error_log("Signup error: " . $e->getMessage());
    sendResponse(false, 'An error occurred during registration');
}
?>

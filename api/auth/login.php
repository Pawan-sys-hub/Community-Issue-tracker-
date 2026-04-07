<?php
/**
 * User Login API
 * Authenticates user and creates session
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
if (empty($data['email']) || empty($data['password'])) {
    sendResponse(false, 'Please provide email and password');
}

// Connect to database
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    sendResponse(false, 'Database connection failed');
}

try {
    // Get user by email
    $query = "SELECT * FROM users WHERE email = :email";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $data['email']);
    $stmt->execute();
    
    if ($stmt->rowCount() === 0) {
        // Log failed login attempt
        logActivity($db, null, 'login_failed', null, null, 'Invalid email: ' . $data['email']);
        sendResponse(false, 'Invalid email or password');
    }
    
    $user = $stmt->fetch();
    
    // Verify password
    if (!password_verify($data['password'], $user['password'])) {
        // Log failed login attempt
        logActivity($db, $user['id'], 'login_failed', 'user', $user['id'], 'Invalid password');
        sendResponse(false, 'Invalid email or password');
    }
    
    // Generate session token
    $session_token = generateToken();
    $expires_at = date('Y-m-d H:i:s', strtotime('+30 days'));
    
    // Create session
    $query = "INSERT INTO sessions (user_id, session_token, expires_at) 
              VALUES (:user_id, :session_token, :expires_at)";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $user['id']);
    $stmt->bindParam(':session_token', $session_token);
    $stmt->bindParam(':expires_at', $expires_at);
    $stmt->execute();
    
    // Log successful login
    logActivity($db, $user['id'], 'user_login', 'user', $user['id'], 'User logged in successfully');
    
    // Prepare user data (exclude password)
    $user_data = array(
        'id' => $user['id'],
        'full_name' => $user['full_name'],
        'fullName' => $user['full_name'], // For frontend compatibility
        'email' => $user['email'],
        'phone' => $user['phone'],
        'role' => $user['role'],
        'created_at' => $user['created_at']
    );
    
    sendResponse(true, 'Login successful', array(
        'user' => $user_data,
        'session_token' => $session_token
    ));
    
} catch(PDOException $e) {
    error_log("Login error: " . $e->getMessage());
    sendResponse(false, 'An error occurred during login');
}
?>

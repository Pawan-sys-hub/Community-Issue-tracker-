<?php
/**
 * Check Session API
 * Verifies session token and returns current user
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, 'Method not allowed');
}

// Get session token from header
$headers = getallheaders();
$session_token = $headers['Authorization'] ?? $headers['authorization'] ?? null;

// Remove "Bearer " prefix if present
if ($session_token && strpos($session_token, 'Bearer ') === 0) {
    $session_token = substr($session_token, 7);
}

if (!$session_token) {
    sendResponse(false, 'Session token required');
}

// Connect to database
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    sendResponse(false, 'Database connection failed');
}

try {
    // Verify session
    $user = verifySession($db, $session_token);
    
    if (!$user) {
        sendResponse(false, 'Invalid or expired session');
    }
    
    // Prepare user data
    $user_data = array(
        'id' => $user['id'],
        'full_name' => $user['full_name'],
        'fullName' => $user['full_name'], // For frontend compatibility
        'email' => $user['email'],
        'role' => $user['role']
    );
    
    sendResponse(true, 'Session valid', array('user' => $user_data));
    
} catch(PDOException $e) {
    error_log("Session check error: " . $e->getMessage());
    sendResponse(false, 'An error occurred');
}
?>

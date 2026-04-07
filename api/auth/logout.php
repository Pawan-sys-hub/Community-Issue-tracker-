<?php
/**
 * User Logout API
 * Destroys user session
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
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
    // Verify session exists
    $user = verifySession($db, $session_token);
    
    if (!$user) {
        sendResponse(false, 'Invalid session');
    }
    
    // Delete session
    $query = "DELETE FROM sessions WHERE session_token = :session_token";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':session_token', $session_token);
    $stmt->execute();
    
    // Log logout
    logActivity($db, $user['user_id'], 'user_logout', 'user', $user['user_id'], 'User logged out');
    
    sendResponse(true, 'Logout successful');
    
} catch(PDOException $e) {
    error_log("Logout error: " . $e->getMessage());
    sendResponse(false, 'An error occurred during logout');
}
?>

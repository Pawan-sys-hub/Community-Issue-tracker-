<?php
/**
 * Get All Users API (Admin Only)
 * Returns all registered users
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
    sendResponse(false, 'Authentication required');
}

// Connect to database
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    sendResponse(false, 'Database connection failed');
}

try {
    // Verify session and check admin role
    $user = verifySession($db, $session_token);
    
    if (!$user) {
        sendResponse(false, 'Invalid or expired session');
    }
    
    if (!isAdmin($user)) {
        sendResponse(false, 'Admin access required');
    }
    
    // Get all users with their issue counts
    $query = "SELECT u.id, u.full_name, u.email, u.phone, u.role, u.created_at,
              (SELECT COUNT(*) FROM issues WHERE user_id = u.id) as total_issues
              FROM users u 
              ORDER BY u.created_at DESC";
    
    $stmt = $db->query($query);
    $users = $stmt->fetchAll();
    
    sendResponse(true, 'Users retrieved successfully', array('users' => $users));
    
} catch(PDOException $e) {
    error_log("Get all users error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while fetching users');
}
?>

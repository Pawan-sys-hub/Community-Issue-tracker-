<?php
/**
 * Get User Issues API
 * Returns issues created by the current user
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
    // Verify session
    $user = verifySession($db, $session_token);
    
    if (!$user) {
        sendResponse(false, 'Invalid or expired session');
    }
    
    // Get issues for current user
    $query = "SELECT i.*, u.full_name as userName 
              FROM issues i 
              JOIN users u ON i.user_id = u.id 
              WHERE i.user_id = :user_id 
              ORDER BY i.created_at DESC";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $user['user_id']);
    $stmt->execute();
    
    $issues = $stmt->fetchAll();
    
    sendResponse(true, 'Issues retrieved successfully', array('issues' => $issues));
    
} catch(PDOException $e) {
    error_log("Get user issues error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while fetching issues');
}
?>

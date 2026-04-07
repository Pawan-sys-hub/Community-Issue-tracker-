<?php
/**
 * Get User Profile API
 * Returns current user's profile information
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
    
    // Get user profile with stats
    $query = "SELECT u.id, u.full_name, u.email, u.phone, u.role, u.created_at,
              (SELECT COUNT(*) FROM issues WHERE user_id = u.id) as total_issues,
              (SELECT COUNT(*) FROM issues WHERE user_id = u.id AND status = 'pending') as pending_issues,
              (SELECT COUNT(*) FROM issues WHERE user_id = u.id AND status = 'in-progress') as inprogress_issues,
              (SELECT COUNT(*) FROM issues WHERE user_id = u.id AND status = 'resolved') as resolved_issues
              FROM users u 
              WHERE u.id = :user_id";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $user['user_id']);
    $stmt->execute();
    
    $profile = $stmt->fetch();
    
    // Format for frontend
    $profile_data = array(
        'id' => $profile['id'],
        'fullName' => $profile['full_name'],
        'full_name' => $profile['full_name'],
        'email' => $profile['email'],
        'phone' => $profile['phone'],
        'role' => $profile['role'],
        'created_at' => $profile['created_at'],
        'stats' => array(
            'total' => (int)$profile['total_issues'],
            'pending' => (int)$profile['pending_issues'],
            'inProgress' => (int)$profile['inprogress_issues'],
            'resolved' => (int)$profile['resolved_issues']
        )
    );
    
    sendResponse(true, 'Profile retrieved successfully', array('profile' => $profile_data));
    
} catch(PDOException $e) {
    error_log("Get profile error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while fetching profile');
}
?>

<?php
/**
 * Get All Issues API (Admin Only)
 * Returns all issues with filtering and search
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
    
    // Build query with filters
    $query = "SELECT i.*, u.full_name as userName, u.email as userEmail, u.phone as userPhone
              FROM issues i 
              JOIN users u ON i.user_id = u.id 
              WHERE 1=1";
    
    $params = array();
    
    // Filter by category
    if (isset($_GET['category']) && $_GET['category'] !== 'all') {
        $query .= " AND i.category = :category";
        $params[':category'] = $_GET['category'];
    }
    
    // Filter by status
    if (isset($_GET['status']) && $_GET['status'] !== 'all') {
        $query .= " AND i.status = :status";
        $params[':status'] = $_GET['status'];
    }
    
    // Search
    if (isset($_GET['search']) && !empty($_GET['search'])) {
        $query .= " AND (i.description LIKE :search OR i.location LIKE :search 
                    OR u.full_name LIKE :search OR i.category LIKE :search)";
        $search_term = '%' . $_GET['search'] . '%';
        $params[':search'] = $search_term;
    }
    
    // Order by created date descending
    $query .= " ORDER BY i.created_at DESC";
    
    $stmt = $db->prepare($query);
    
    foreach ($params as $key => $value) {
        $stmt->bindValue($key, $value);
    }
    
    $stmt->execute();
    $issues = $stmt->fetchAll();
    
    sendResponse(true, 'Issues retrieved successfully', array('issues' => $issues));
    
} catch(PDOException $e) {
    error_log("Get all issues error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while fetching issues');
}
?>

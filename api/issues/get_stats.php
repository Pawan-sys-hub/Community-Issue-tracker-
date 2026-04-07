<?php
/**
 * Get Statistics API
 * Returns issue statistics
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, 'Method not allowed');
}

// Connect to database (no auth required for public stats)
$database = new Database();
$db = $database->getConnection();

if (!$db) {
    sendResponse(false, 'Database connection failed');
}

try {
    // Get total issues
    $query = "SELECT COUNT(*) as total FROM issues";
    $stmt = $db->query($query);
    $total = $stmt->fetch()['total'];
    
    // Get pending issues
    $query = "SELECT COUNT(*) as pending FROM issues WHERE status = 'pending'";
    $stmt = $db->query($query);
    $pending = $stmt->fetch()['pending'];
    
    // Get in-progress issues
    $query = "SELECT COUNT(*) as in_progress FROM issues WHERE status = 'in-progress'";
    $stmt = $db->query($query);
    $in_progress = $stmt->fetch()['in_progress'];
    
    // Get resolved issues
    $query = "SELECT COUNT(*) as resolved FROM issues WHERE status = 'resolved'";
    $stmt = $db->query($query);
    $resolved = $stmt->fetch()['resolved'];
    
    // Get total users
    $query = "SELECT COUNT(*) as users FROM users";
    $stmt = $db->query($query);
    $users = $stmt->fetch()['users'];
    
    $stats = array(
        'total' => (int)$total,
        'pending' => (int)$pending,
        'inProgress' => (int)$in_progress,
        'resolved' => (int)$resolved,
        'users' => (int)$users
    );
    
    sendResponse(true, 'Statistics retrieved successfully', array('stats' => $stats));
    
} catch(PDOException $e) {
    error_log("Get stats error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while fetching statistics');
}
?>

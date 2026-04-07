<?php
/**
 * Update Issue API (Admin Only)
 * Updates issue status
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Only allow PUT requests
if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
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

// Get posted data
$data = json_decode(file_get_contents("php://input"), true);

// Validate required fields
if (empty($data['issue_id']) || empty($data['status'])) {
    sendResponse(false, 'Issue ID and status are required');
}

// Validate status
$valid_statuses = ['pending', 'in-progress', 'resolved'];
if (!in_array($data['status'], $valid_statuses)) {
    sendResponse(false, 'Invalid status');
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
    
    // Check if issue exists
    $query = "SELECT id, status FROM issues WHERE id = :issue_id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':issue_id', $data['issue_id']);
    $stmt->execute();
    
    if ($stmt->rowCount() === 0) {
        sendResponse(false, 'Issue not found');
    }
    
    $old_issue = $stmt->fetch();
    
    // Update issue status
    $query = "UPDATE issues SET status = :status WHERE id = :issue_id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':status', $data['status']);
    $stmt->bindParam(':issue_id', $data['issue_id']);
    
    if ($stmt->execute()) {
        // Log activity
        $details = "Changed status from {$old_issue['status']} to {$data['status']}";
        logActivity($db, $user['user_id'], 'issue_updated', 'issue', $data['issue_id'], $details);
        
        sendResponse(true, 'Issue updated successfully');
    } else {
        sendResponse(false, 'Failed to update issue');
    }
    
} catch(PDOException $e) {
    error_log("Update issue error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while updating issue');
}
?>

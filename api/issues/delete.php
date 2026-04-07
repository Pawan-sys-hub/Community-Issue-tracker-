<?php
/**
 * Delete Issue API (Admin Only)
 * Deletes issue and associated photo
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Only allow DELETE requests
if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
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

// Get issue ID from query parameter
$issue_id = $_GET['issue_id'] ?? null;

if (!$issue_id) {
    sendResponse(false, 'Issue ID is required');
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
    
    // Get issue details (to delete photo)
    $query = "SELECT id, photo, category FROM issues WHERE id = :issue_id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':issue_id', $issue_id);
    $stmt->execute();
    
    if ($stmt->rowCount() === 0) {
        sendResponse(false, 'Issue not found');
    }
    
    $issue = $stmt->fetch();
    
    // Delete issue from database
    $query = "DELETE FROM issues WHERE id = :issue_id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':issue_id', $issue_id);
    
    if ($stmt->execute()) {
        // Delete photo file if exists
        if ($issue['photo']) {
            $upload_dir = dirname(__DIR__) . '/uploads';
            deleteUploadedFile($issue['photo'], $upload_dir);
        }
        
        // Log activity
        $details = "Deleted issue in category: {$issue['category']}";
        logActivity($db, $user['user_id'], 'issue_deleted', 'issue', $issue_id, $details);
        
        sendResponse(true, 'Issue deleted successfully');
    } else {
        sendResponse(false, 'Failed to delete issue');
    }
    
} catch(PDOException $e) {
    error_log("Delete issue error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while deleting issue');
}
?>

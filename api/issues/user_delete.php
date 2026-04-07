<?php
/**
 * User Delete Issue API
 * Allows a logged-in user to delete their OWN issue
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Allow DELETE requests
if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    sendResponse(false, 'Method not allowed');
}

// Get session token from header
$headers = getallheaders();
$session_token = $headers['Authorization'] ?? $headers['authorization'] ?? null;

if ($session_token && strpos($session_token, 'Bearer ') === 0) {
    $session_token = substr($session_token, 7);
}

if (!$session_token) {
    sendResponse(false, 'Authentication required');
}

// Get issue ID from query param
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
    // Verify session
    $user = verifySession($db, $session_token);

    if (!$user) {
        sendResponse(false, 'Invalid or expired session');
    }

    // Verify ownership — user can only delete their own issues
    $stmt = $db->prepare("SELECT id, photo, category FROM issues WHERE id = :issue_id AND user_id = :user_id");
    $stmt->bindParam(':issue_id', $issue_id);
    $stmt->bindParam(':user_id', $user['user_id']);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse(false, 'Issue not found or you do not have permission to delete it');
    }

    $issue = $stmt->fetch();

    // Delete from database
    $stmt = $db->prepare("DELETE FROM issues WHERE id = :issue_id AND user_id = :user_id");
    $stmt->bindParam(':issue_id', $issue_id);
    $stmt->bindParam(':user_id', $user['user_id']);

    if ($stmt->execute()) {
        // Delete associated photo file
        if ($issue['photo']) {
            $upload_dir = dirname(__DIR__) . '/uploads';
            deleteUploadedFile($issue['photo'], $upload_dir);
        }

        logActivity($db, $user['user_id'], 'issue_deleted_by_user', 'issue', $issue_id,
                   "User deleted issue in category: {$issue['category']}");

        sendResponse(true, 'Issue deleted successfully');
    } else {
        sendResponse(false, 'Failed to delete issue');
    }

} catch (PDOException $e) {
    error_log("User delete issue error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while deleting issue');
}
?>

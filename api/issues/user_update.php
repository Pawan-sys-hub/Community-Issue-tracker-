<?php
/**
 * User Update Issue API
 * Allows a logged-in user to edit their OWN issue (category, description, location, photo)
 */

require_once '../../includes/cors.php';
require_once '../../includes/functions.php';
require_once '../config/database.php';

// Allow POST (using _method override for FormData compatibility)
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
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

    // Get form data
    $issue_id   = $_POST['issue_id']    ?? null;
    $category   = $_POST['category']    ?? null;
    $description = $_POST['description'] ?? null;
    $location   = $_POST['location']    ?? null;

    if (empty($issue_id) || empty($category) || empty($description) || empty($location)) {
        sendResponse(false, 'All fields (issue_id, category, description, location) are required');
    }

    // Validate category
    $valid_categories = ['Roads', 'Water', 'Electricity', 'Waste', 'Parks', 'Safety', 'Healthcare', 'Education', 'Other'];
    if (!in_array($category, $valid_categories)) {
        sendResponse(false, 'Invalid category');
    }

    // Verify ownership
    $stmt = $db->prepare("SELECT id, photo FROM issues WHERE id = :issue_id AND user_id = :user_id");
    $stmt->bindParam(':issue_id', $issue_id);
    $stmt->bindParam(':user_id', $user['user_id']);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        sendResponse(false, 'Issue not found or you do not have permission to edit it');
    }

    $existing_issue = $stmt->fetch();
    $photo_filename = $existing_issue['photo']; // Keep old photo by default

    // Handle optional new photo upload
    if (isset($_FILES['photo']) && $_FILES['photo']['error'] !== UPLOAD_ERR_NO_FILE && $_FILES['photo']['size'] > 0) {
        $upload_dir = dirname(__DIR__) . '/uploads';

        if (!file_exists($upload_dir)) {
            mkdir($upload_dir, 0755, true);
        }

        $upload_result = uploadImage($_FILES['photo'], $upload_dir);

        if (!$upload_result['success']) {
            sendResponse(false, $upload_result['message']);
        }

        // Delete old photo
        if ($existing_issue['photo']) {
            deleteUploadedFile($existing_issue['photo'], $upload_dir);
        }

        $photo_filename = $upload_result['filename'];
    }

    // Update issue
    $query = "UPDATE issues SET category = :category, description = :description, location = :location, photo = :photo WHERE id = :issue_id AND user_id = :user_id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':category',    $category);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':location',    $location);
    $stmt->bindParam(':photo',       $photo_filename);
    $stmt->bindParam(':issue_id',    $issue_id);
    $stmt->bindParam(':user_id',     $user['user_id']);

    if ($stmt->execute()) {
        logActivity($db, $user['user_id'], 'issue_edited_by_user', 'issue', $issue_id,
                   "User edited issue #$issue_id in category: $category");
        sendResponse(true, 'Issue updated successfully');
    } else {
        sendResponse(false, 'Failed to update issue');
    }

} catch (PDOException $e) {
    error_log("User update issue error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while updating issue');
}
?>

<?php
/**
 * Create Issue API
 * Creates new community issue with optional photo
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
    $category = $_POST['category'] ?? null;
    $description = $_POST['description'] ?? null;
    $location = $_POST['location'] ?? null;
    
    // Validate required fields
    if (empty($category) || empty($description) || empty($location)) {
        sendResponse(false, 'Please provide all required fields');
    }
    
    // Handle photo upload — photo is REQUIRED
    $photo_filename = null;
    if (!isset($_FILES['photo']) || $_FILES['photo']['error'] === UPLOAD_ERR_NO_FILE || $_FILES['photo']['size'] === 0) {
        sendResponse(false, 'A photo is required to report an issue');
    }
    if (true) { // photo present, proceed
        $upload_dir = dirname(__DIR__) . '/uploads';
        
        // Create uploads directory if it doesn't exist
        if (!file_exists($upload_dir)) {
            mkdir($upload_dir, 0755, true);
        }
        
        $upload_result = uploadImage($_FILES['photo'], $upload_dir);
        
        if (!$upload_result['success']) {
            sendResponse(false, $upload_result['message']);
        }
        
        $photo_filename = $upload_result['filename'];
    }
    
    // Insert issue
    $query = "INSERT INTO issues (user_id, category, description, location, photo, status) 
              VALUES (:user_id, :category, :description, :location, :photo, 'pending')";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $user['user_id']);
    $stmt->bindParam(':category', $category);
    $stmt->bindParam(':description', $description);
    $stmt->bindParam(':location', $location);
    $stmt->bindParam(':photo', $photo_filename);
    
    if ($stmt->execute()) {
        $issue_id = $db->lastInsertId();
        
        // Log activity
        logActivity($db, $user['user_id'], 'issue_created', 'issue', $issue_id, 
                   "Created issue in category: $category");
        
        sendResponse(true, 'Issue reported successfully', array('issue_id' => $issue_id));
    } else {
        // Delete uploaded photo if database insert failed
        if ($photo_filename) {
            deleteUploadedFile($photo_filename, $upload_dir);
        }
        sendResponse(false, 'Failed to create issue');
    }
    
} catch(PDOException $e) {
    error_log("Create issue error: " . $e->getMessage());
    sendResponse(false, 'An error occurred while creating issue');
}
?>

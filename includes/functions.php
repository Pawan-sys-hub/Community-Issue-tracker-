<?php
/**
 * Helper Functions
 * Common utility functions used across the application
 */

/**
 * Send JSON response
 */
function sendResponse($success, $message, $data = null) {
    $response = array(
        'success' => $success,
        'message' => $message
    );
    
    if ($data !== null) {
        $response = array_merge($response, $data);
    }
    
    echo json_encode($response);
    exit;
}

/**
 * Validate email format
 */
function isValidEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

/**
 * Sanitize input
 */
function sanitizeInput($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data, ENT_QUOTES, 'UTF-8');
    return $data;
}

/**
 * Generate random token
 */
function generateToken($length = 64) {
    return bin2hex(random_bytes($length / 2));
}

/**
 * Verify session token
 */
function verifySession($db, $token) {
    if (!$token) {
        return false;
    }
    
    $query = "SELECT s.*, u.id, u.full_name, u.email, u.role 
              FROM sessions s 
              JOIN users u ON s.user_id = u.id 
              WHERE s.session_token = :token 
              AND s.expires_at > NOW()";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':token', $token);
    $stmt->execute();
    
    return $stmt->fetch();
}

/**
 * Log activity
 */
function logActivity($db, $user_id, $action, $entity_type = null, $entity_id = null, $details = null) {
    $ip_address = $_SERVER['REMOTE_ADDR'] ?? null;
    
    $query = "INSERT INTO activity_logs 
              (user_id, action, entity_type, entity_id, details, ip_address) 
              VALUES (:user_id, :action, :entity_type, :entity_id, :details, :ip_address)";
    
    $stmt = $db->prepare($query);
    $stmt->bindParam(':user_id', $user_id);
    $stmt->bindParam(':action', $action);
    $stmt->bindParam(':entity_type', $entity_type);
    $stmt->bindParam(':entity_id', $entity_id);
    $stmt->bindParam(':details', $details);
    $stmt->bindParam(':ip_address', $ip_address);
    
    return $stmt->execute();
}

/**
 * Check if user is admin
 */
function isAdmin($user) {
    return isset($user['role']) && $user['role'] === 'admin';
}

/**
 * Validate file upload
 */
function validateImageUpload($file) {
    $allowed_types = ['image/jpeg', 'image/png', 'image/jpg'];
    $max_size = 5 * 1024 * 1024; // 5MB
    
    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['valid' => false, 'message' => 'Upload error occurred'];
    }
    
    if (!in_array($file['type'], $allowed_types)) {
        return ['valid' => false, 'message' => 'Only JPG and PNG files are allowed'];
    }
    
    if ($file['size'] > $max_size) {
        return ['valid' => false, 'message' => 'File size must be less than 5MB'];
    }
    
    return ['valid' => true];
}

/**
 * Upload image file
 */
function uploadImage($file, $upload_dir) {
    $validation = validateImageUpload($file);
    
    if (!$validation['valid']) {
        return ['success' => false, 'message' => $validation['message']];
    }
    
    // Generate unique filename
    $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = uniqid('issue_', true) . '.' . $extension;
    $filepath = $upload_dir . '/' . $filename;
    
    if (move_uploaded_file($file['tmp_name'], $filepath)) {
        return ['success' => true, 'filename' => $filename];
    }
    
    return ['success' => false, 'message' => 'Failed to upload file'];
}

/**
 * Delete uploaded file
 */
function deleteUploadedFile($filename, $upload_dir) {
    if ($filename && file_exists($upload_dir . '/' . $filename)) {
        return unlink($upload_dir . '/' . $filename);
    }
    return false;
}
?>

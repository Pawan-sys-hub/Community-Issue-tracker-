// ===================================
// Utility Functions for NagrikSewa
// Client-side helpers and validation
// ===================================

// Notification System
function showNotification(type, title, message) {
  const container = document.getElementById('notificationContainer');
  if (!container) return;

  const notification = document.createElement('div');
  notification.className = `notification ${type}`;

  const iconMap = {
    'success': 'fa-check-circle',
    'error': 'fa-exclamation-circle',
    'info': 'fa-info-circle'
  };

  notification.innerHTML = `
        <i class="fas ${iconMap[type] || 'fa-info-circle'}"></i>
        <div class="notification-content">
            <h4>${title}</h4>
            <p>${message}</p>
        </div>
    `;

  container.appendChild(notification);

  // Auto remove after 5 seconds
  setTimeout(() => {
    notification.style.animation = 'slideIn 0.3s reverse';
    setTimeout(() => notification.remove(), 300);
  }, 5000);
}

// Form Validation
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

function validatePassword(password) {
  // At least 6 characters minimum for backend compatibility
  const hasLength = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  return {
    isValid: hasLength,
    hasLength,
    hasUpper,
    hasLower,
    hasNumber
  };
}

function getPasswordStrength(password) {
  const validation = validatePassword(password);
  const score = [
    validation.hasLength,
    validation.hasUpper,
    validation.hasLower,
    validation.hasNumber
  ].filter(Boolean).length;

  if (score <= 2) return { strength: 'weak', text: 'Weak password' };
  if (score === 3) return { strength: 'medium', text: 'Medium password' };
  return { strength: 'strong', text: 'Strong password' };
}

function showError(inputId, message) {
  const input = document.getElementById(inputId);
  const errorDiv = document.getElementById(`${inputId}Error`);

  if (input) input.classList.add('error');
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
  }
}

function clearError(inputId) {
  const input = document.getElementById(inputId);
  const errorDiv = document.getElementById(`${inputId}Error`);

  if (input) input.classList.remove('error');
  if (errorDiv) {
    errorDiv.textContent = '';
    errorDiv.classList.remove('show');
  }
}

function clearAllErrors() {
  document.querySelectorAll('.error-message').forEach(el => el.classList.remove('show'));
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
}

// Date Formatting
function formatDate(dateString) {
  const date = new Date(dateString);
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

function formatDateTime(dateString) {
  const date = new Date(dateString);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  };
  return date.toLocaleDateString('en-US', options);
}

// File Validation
function validateFile(file) {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

  if (!file) return { valid: false, error: 'No file selected' };

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Only JPG and PNG files are allowed' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'File size must be less than 5MB' };
  }

  return { valid: true };
}

// Image to Base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

// Authentication Helpers
function isLoggedIn() {
  return getSessionToken() !== null;
}

function getCurrentUser() {
  const userStr = localStorage.getItem('current_user');
  return userStr ? JSON.parse(userStr) : null;
}

function requireAuth(redirectTo = 'login.html') {
  if (!isLoggedIn()) {
    window.location.href = redirectTo;
    return false;
  }
  return true;
}

function requireAdmin() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}

async function logout() {
  try {
    // Call logout API
    const result = await apiCall(API_CONFIG.endpoints.logout, 'POST');

    // Clear local data
    clearSessionToken();
    localStorage.removeItem('current_user');

    showNotification('success', 'Logged Out', 'You have been successfully logged out');

    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1000);
  } catch (error) {
    // Clear local data anyway
    clearSessionToken();
    localStorage.removeItem('current_user');
    window.location.href = 'index.html';
  }
}

// Statistics Calculations
function calculateStats(issues) {
  return {
    total: issues.length,
    pending: issues.filter(i => i.status === 'pending').length,
    inProgress: issues.filter(i => i.status === 'in-progress').length,
    resolved: issues.filter(i => i.status === 'resolved').length
  };
}

// ===================================
// API Configuration
// ===================================

const API_CONFIG = {
  baseURL: window.location.origin + '/nagriksewa1/api',
  endpoints: {
    // Authentication
    signup: '/auth/signup.php',
    login: '/auth/login.php',
    logout: '/auth/logout.php',
    checkSession: '/auth/check_session.php',

    // Issues
    createIssue: '/issues/create.php',
    getAllIssues: '/issues/get_all.php',
    getUserIssues: '/issues/get_user_issues.php',
    getStats: '/issues/get_stats.php',
    updateIssue: '/issues/update.php',
    deleteIssue: '/issues/delete.php',
    userUpdateIssue: '/issues/user_update.php',
    userDeleteIssue: '/issues/user_delete.php',

    // Users
    getProfile: '/users/get_profile.php',
    getAllUsers: '/users/get_all.php'
  }
};

// Get session token from localStorage
function getSessionToken() {
  return localStorage.getItem('session_token');
}

// Set session token
function setSessionToken(token) {
  localStorage.setItem('session_token', token);
}

// Clear session token
function clearSessionToken() {
  localStorage.removeItem('session_token');
}

/**
 * Make API request
 */
async function apiCall(endpoint, method = 'GET', data = null, useFormData = false) {
  const url = API_CONFIG.baseURL + endpoint;
  const token = getSessionToken();

  const headers = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = {
    method: method,
    headers: headers
  };

  if (data) {
    if (useFormData) {
      options.body = data;
    } else {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }
  }

  try {
    const response = await fetch(url, options);
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('API Error:', error);
    return {
      success: false,
      message: 'Network error occurred'
    };
  }
}

// ===================================
// Main Application Logic for NagrikSewa
// Backend API Integration
// ===================================

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', async function () {
  // Get current page
  const currentPage = window.location.pathname.split('/').pop();

  // Page-specific initialization
  switch (currentPage) {
    case 'index.html':
    case '':
      await initIndexPage();
      break;
    case 'login.html':
      initLoginPage();
      break;
    case 'signup.html':
      initSignupPage();
      break;
    case 'profile.html':
      await initProfilePage();
      break;
    // admin.html uses its own admin.js
  }

  // Global navigation toggle
  initNavToggle();

  // Global logout
  initLogout();
});

// ===================================
// Navigation Toggle (Mobile)
// ===================================
function initNavToggle() {
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      navMenu.classList.toggle('active');
    });
  }
}

// ===================================
// Logout Functionality
// ===================================
function initLogout() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      await logout();
    });
  }
}

// ===================================
// INDEX PAGE
// ===================================
async function initIndexPage() {
  updateNavForAuth();
  await updateStats();
  initIssueForm();
  initFileUpload();
}

function updateNavForAuth() {
  const currentUser = getCurrentUser();
  const navList = document.querySelector('.nav-list');

  if (currentUser && navList) {
    // Replace login/signup with profile/logout
    const loginLink = navList.querySelector('a[href="login.html"]');
    const signupLink = navList.querySelector('a[href="signup.html"]');

    if (loginLink && signupLink) {
      loginLink.parentElement.innerHTML = `<a href="profile.html" class="nav-link"><i class="fas fa-user"></i> Profile</a>`;
      signupLink.parentElement.innerHTML = `<a href="#" class="nav-link btn btn-primary" id="logoutBtn"><i class="fas fa-sign-out-alt"></i> Logout</a>`;
      initLogout();
    }

    // Show admin link if  admin
    if (currentUser.role === 'admin') {
      const profileLink = navList.querySelector('a[href="profile.html"]').parentElement;
      const adminLi = document.createElement('li');
      adminLi.innerHTML = `<a href="admin.html" class="nav-link"><i class="fas fa-chart-line"></i> Admin</a>`;
      profileLink.after(adminLi);
    }
  }
}

async function updateStats() {
  try {
    const result = await apiCall(API_CONFIG.endpoints.getStats, 'GET');

    if (result.success && result.stats) {
      const totalIssuesEl = document.getElementById('totalIssues');
      const resolvedIssuesEl = document.getElementById('resolvedIssues');
      const activeUsersEl = document.getElementById('activeUsers');

      if (totalIssuesEl) animateCounter(totalIssuesEl, result.stats.total);
      if (resolvedIssuesEl) animateCounter(resolvedIssuesEl, result.stats.resolved);
      if (activeUsersEl) animateCounter(activeUsersEl, result.stats.users);
    }
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

function animateCounter(element, target) {
  let current = 0;
  const increment = target / 50 || 1;
  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      element.textContent = target;
      clearInterval(timer);
    } else {
      element.textContent = Math.floor(current);
    }
  }, 20);
}

function initIssueForm() {
  const form = document.getElementById('issueForm');
  if (!form) return;

  // Pre-fill if logged in
  const currentUser = getCurrentUser();
  if (currentUser) {
    const nameField = document.getElementById('name');
    const emailField = document.getElementById('email');
    if (nameField) nameField.value = currentUser.fullName || currentUser.full_name;
    if (emailField) emailField.value = currentUser.email;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAllErrors();

    // Check if logged in
    if (!isLoggedIn()) {
      showNotification('error', 'Login Required', 'Please login to report an issue');
      setTimeout(() => window.location.href = 'login.html', 1500);
      return;
    }

    // Get form data
    const formData = new FormData(form);
    const category = formData.get('category');
    const description = formData.get('description');
    const location = formData.get('location');
    const photoFile = formData.get('photo');

    // Validation
    if (!category) {
      showError('category', 'Please select a category');
      return;
    }

    if (!description || !description.trim()) {
      showError('description', 'Please provide a description');
      return;
    }

    if (!location || !location.trim()) {
      showError('location', 'Please provide a location');
      return;
    }

    // Photo is REQUIRED
    if (!photoFile || photoFile.size === 0) {
      showError('photo', 'A photo is required to report an issue');
      return;
    }

    // Validate photo
    if (photoFile && photoFile.size > 0) {
      const validation = validateFile(photoFile);
      if (!validation.valid) {
        showError('photo', validation.error);
        return;
      }
    }

    // Create API form data
    const apiFormData = new FormData();
    apiFormData.append('category', category);
    apiFormData.append('description', description);
    apiFormData.append('location', location);
    if (photoFile && photoFile.size > 0) {
      apiFormData.append('photo', photoFile);
    }

    try {
      const result = await apiCall(API_CONFIG.endpoints.createIssue, 'POST', apiFormData, true);

      if (result.success) {
        showNotification('success', 'Issue Reported', 'Your issue has been successfully submitted');
        form.reset();
        const photoPreviewContainer = document.getElementById('photoPreviewContainer');
        if (photoPreviewContainer) photoPreviewContainer.classList.remove('show');

        // Update stats
        setTimeout(() => updateStats(), 500);
      } else {
        showNotification('error', 'Submission Failed', result.message || 'Failed to submit issue');
      }
    } catch (error) {
      console.error('Error submitting issue:', error);
      showNotification('error', 'Error', 'An error occurred while submitting the issue');
    }
  });
}

function initFileUpload() {
  const fileInput = document.getElementById('photo');
  const fileUploadArea = document.getElementById('fileUploadArea');
  const fileInfo = document.getElementById('fileInfo');
  const photoPreview = document.getElementById('photoPreview');
  const photoPreviewContainer = document.getElementById('photoPreviewContainer');
  const removePhotoBtn = document.getElementById('removePhotoBtn');

  if (!fileInput) return;

  // File select
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      const validation = validateFile(file);
      if (!validation.valid) {
        showError('photo', validation.error);
        fileInput.value = '';
        return;
      }

      clearError('photo');
      fileInfo.textContent = `Selected: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`;

      // Show preview
      try {
        const base64 = await fileToBase64(file);
        photoPreview.innerHTML = `<img src="${base64}" alt="Preview">`;
        photoPreviewContainer.classList.add('show');
      } catch (error) {
        showError('photo', 'Error loading preview');
      }
    }
  });

  // Drag and drop
  if (fileUploadArea) {
    fileUploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      fileUploadArea.classList.add('dragover');
    });

    fileUploadArea.addEventListener('dragleave', () => {
      fileUploadArea.classList.remove('dragover');
    });

    fileUploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      fileUploadArea.classList.remove('dragover');

      const file = e.dataTransfer.files[0];
      if (file) {
        fileInput.files = e.dataTransfer.files;
        fileInput.dispatchEvent(new Event('change'));
      }
    });
  }

  // Remove photo
  if (removePhotoBtn) {
    removePhotoBtn.addEventListener('click', () => {
      fileInput.value = '';
      fileInfo.textContent = 'No file selected';
      photoPreviewContainer.classList.remove('show');
      clearError('photo');
    });
  }
}

// ===================================
// LOGIN PAGE
// ===================================
function initLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  // Redirect if already logged in
  if (isLoggedIn()) {
    window.location.href = 'profile.html';
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAllErrors();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // Validation
    if (!validateEmail(email)) {
      showError('email', 'Please enter a valid email');
      return;
    }

    if (!password) {
      showError('password', 'Please enter your password');
      return;
    }

    try {
      const result = await apiCall(API_CONFIG.endpoints.login, 'POST', { email, password });

      if (result.success) {
        // Store session token and user data
        setSessionToken(result.session_token);
        localStorage.setItem('current_user', JSON.stringify(result.user));

        showNotification('success', 'Login Successful', `Welcome back, ${result.user.fullName}!`);

        setTimeout(() => {
          window.location.href = result.user.role === 'admin' ? 'admin.html' : 'profile.html';
        }, 1000);
      } else {
        showNotification('error', 'Login Failed', result.message || 'Invalid email or password');
      }
    } catch (error) {
      console.error('Login error:', error);
      showNotification('error', 'Error', 'An error occurred during login');
    }
  });
}

// ===================================
// SIGNUP PAGE
// ===================================
function initSignupPage() {
  const form = document.getElementById('signupForm');
  if (!form) return;

  // Redirect if already logged in
  if (isLoggedIn()) {
    window.location.href = 'profile.html';
    return;
  }

  // Password strength indicator
  const passwordInput = document.getElementById('password');
  const strengthBar = document.getElementById('passwordStrengthBar');
  const strengthText = document.getElementById('passwordStrengthText');
  const strengthContainer = document.getElementById('passwordStrength');

  if (passwordInput && strengthBar) {
    passwordInput.addEventListener('input', () => {
      const password = passwordInput.value;
      if (password.length > 0) {
        const result = getPasswordStrength(password);
        strengthContainer.classList.add('show');
        strengthBar.className = `password-strength-bar ${result.strength}`;
        strengthText.textContent = result.text;
        strengthText.classList.add('show');
      } else {
        strengthContainer.classList.remove('show');
        strengthText.classList.remove('show');
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAllErrors();

    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const terms = document.getElementById('terms').checked;

    // Validation
    if (!fullName) {
      showError('fullName', 'Please enter your full name');
      return;
    }

    if (!validateEmail(email)) {
      showError('email', 'Please enter a valid email');
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      showError('password', 'Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      showError('confirmPassword', 'Passwords do not match');
      return;
    }

    if (!terms) {
      showError('terms', 'Please accept the terms and conditions');
      return;
    }

    try {
      const result = await apiCall(API_CONFIG.endpoints.signup, 'POST', {
        full_name: fullName,
        email,
        phone,
        password
      });

      if (result.success) {
        showNotification('success', 'Account Created', 'Your account has been successfully created! Please login.');

        setTimeout(() => {
          window.location.href = 'login.html';
        }, 1500);
      } else {
        showNotification('error', 'Registration Failed', result.message || 'Failed to create account');
      }
    } catch (error) {
      console.error('Signup error:', error);
      showNotification('error', 'Error', 'An error occurred during registration');
    }
  });
}

// ===================================
// PROFILE PAGE
// ===================================
async function initProfilePage() {
  if (!requireAuth()) return;

  try {
    // Get user profile with stats
    const profileResult = await apiCall(API_CONFIG.endpoints.getProfile, 'GET');

    if (!profileResult.success) {
      showNotification('error', 'Error', 'Failed to load profile');
      await logout();
      return;
    }

    const profile = profileResult.profile;

    // Update profile info
    document.getElementById('profileName').textContent = profile.fullName;
    document.getElementById('profileEmail').textContent = profile.email;
    document.getElementById('profilePhone').textContent = profile.phone || 'N/A';
    document.getElementById('profileDate').textContent = formatDate(profile.created_at);

    // Set avatar initial
    const initials = profile.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('profileAvatar').textContent = initials;

    // Show admin link if admin
    if (profile.role === 'admin') {
      const adminLink = document.getElementById('adminLink');
      if (adminLink) adminLink.style.display = '';
    }

    // Update stats
    document.getElementById('userTotalIssues').textContent = profile.stats.total;
    document.getElementById('userPendingIssues').textContent = profile.stats.pending;
    document.getElementById('userInProgressIssues').textContent = profile.stats.inProgress;
    document.getElementById('userResolvedIssues').textContent = profile.stats.resolved;

    // Load user issues
    await loadUserIssues();
  } catch (error) {
    console.error('Profile error:', error);
    showNotification('error', 'Error', 'Failed to load profile');
  }
}

async function loadUserIssues() {
  try {
    const result = await apiCall(API_CONFIG.endpoints.getUserIssues, 'GET');

    const tbody = document.getElementById('issuesTableBody');
    if (!tbody) return;

    if (!result.success || !result.issues || result.issues.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 3rem; color: var(--text-tertiary);">
            <i class="fas fa-inbox" style="font-size: 3rem; margin-bottom: 1rem; display: block; color: var(--primary-400);"></i>
            <p style="font-size:1.1rem; font-weight:600; color:var(--text-primary); margin-bottom:0.5rem;">No issues reported yet</p>
            <p style="margin-bottom:1.5rem;">Once you report an issue, <strong>Edit</strong> and <strong>Delete</strong> buttons will appear here for each issue.</p>
            <a href="index.html#report" class="btn btn-primary" style="display:inline-flex;">
              <i class="fas fa-plus-circle"></i>&nbsp; Report Your First Issue
            </a>
          </td>
        </tr>
      `;
      return;
    }

    // Store issues globally for edit modal
    window._userIssues = result.issues;

    tbody.innerHTML = result.issues.map(issue => `
      <tr>
        <td>#${issue.id}</td>
        <td>${issue.category}</td>
        <td>${issue.description.substring(0, 50)}${issue.description.length > 50 ? '...' : ''}</td>
        <td>${issue.location}</td>
        <td><span class="status-badge ${issue.status}">${issue.status.replace('-', ' ')}</span></td>
        <td>${formatDate(issue.created_at)}</td>
        <td style="white-space:nowrap;">
          <button
            onclick="openUserEditModal(${issue.id})"
            title="Edit this issue"
            style="display:inline-flex;align-items:center;gap:0.3rem;padding:0.35rem 0.75rem;border-radius:6px;background:#eff6ff;color:#2563eb;border:1.5px solid #2563eb;font-size:0.82rem;font-weight:600;cursor:pointer;transition:all 0.2s;"
            onmouseover="this.style.background='#2563eb';this.style.color='#fff';"
            onmouseout="this.style.background='#eff6ff';this.style.color='#2563eb';">
            <i class="fas fa-edit"></i> Edit
          </button>
          <button
            onclick="openUserDeleteModal(${issue.id})"
            title="Delete this issue"
            style="display:inline-flex;align-items:center;gap:0.3rem;padding:0.35rem 0.75rem;border-radius:6px;background:#fef2f2;color:#ef4444;border:1.5px solid #ef4444;font-size:0.82rem;font-weight:600;cursor:pointer;margin-left:0.4rem;transition:all 0.2s;"
            onmouseover="this.style.background='#ef4444';this.style.color='#fff';"
            onmouseout="this.style.background='#fef2f2';this.style.color='#ef4444';">
            <i class="fas fa-trash"></i> Delete
          </button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    console.error('Error loading issues:', error);
  }
}

// ===================================
// USER ISSUE EDIT / DELETE
// ===================================
let _userEditingIssueId = null;
let _userDeletingIssueId = null;

function openUserEditModal(issueId) {
  const issue = (window._userIssues || []).find(i => i.id == issueId);
  if (!issue) return;

  _userEditingIssueId = issueId;

  // Populate fields
  document.getElementById('uEditCategory').value = issue.category;
  document.getElementById('uEditDescription').value = issue.description;
  document.getElementById('uEditLocation').value = issue.location;

  // Show existing photo if any
  const preview = document.getElementById('uEditPhotoPreview');
  if (preview) {
    if (issue.photo) {
      const baseUrl = window.location.origin + '/nagriksewa1/api/uploads/';
      preview.innerHTML = `<img src="${baseUrl}${issue.photo}" alt="Current photo" style="max-width:100%;border-radius:8px;">`;
    } else {
      preview.innerHTML = '<p style="color:var(--text-tertiary); font-size:0.85rem;">No photo uploaded</p>';
    }
  }

  const modal = document.getElementById('userEditModal');
  if (modal) { modal.classList.add('active'); document.body.style.overflow = 'hidden'; }
}

function openUserDeleteModal(issueId) {
  _userDeletingIssueId = issueId;
  const modal = document.getElementById('userDeleteModal');
  if (modal) { modal.classList.add('active'); document.body.style.overflow = 'hidden'; }
}

function closeUserModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
  document.body.style.overflow = '';
}

async function saveUserIssueEdit() {
  if (!_userEditingIssueId) return;

  const category = document.getElementById('uEditCategory').value;
  const description = document.getElementById('uEditDescription').value.trim();
  const location = document.getElementById('uEditLocation').value.trim();
  const photoFile = document.getElementById('uEditPhoto').files[0];

  if (!category || !description || !location) {
    showNotification('error', 'Validation Error', 'Category, description and location are required');
    return;
  }

  const fd = new FormData();
  fd.append('issue_id', _userEditingIssueId);
  fd.append('category', category);
  fd.append('description', description);
  fd.append('location', location);
  if (photoFile && photoFile.size > 0) fd.append('photo', photoFile);

  try {
    const result = await apiCall(API_CONFIG.endpoints.userUpdateIssue, 'POST', fd, true);
    if (result.success) {
      showNotification('success', 'Issue Updated', 'Your issue has been updated successfully');
      closeUserModal('userEditModal');
      await loadUserIssues();
    } else {
      showNotification('error', 'Update Failed', result.message || 'Failed to update issue');
    }
  } catch (err) {
    console.error(err);
    showNotification('error', 'Error', 'An error occurred while updating issue');
  }
}

async function confirmUserDeleteIssue() {
  if (!_userDeletingIssueId) return;
  try {
    const result = await apiCall(`${API_CONFIG.endpoints.userDeleteIssue}?issue_id=${_userDeletingIssueId}`, 'DELETE');
    if (result.success) {
      showNotification('success', 'Issue Deleted', 'Your issue has been deleted');
      closeUserModal('userDeleteModal');
      await loadUserIssues();
      // Refresh stats
      const profileResult = await apiCall(API_CONFIG.endpoints.getProfile, 'GET');
      if (profileResult.success && profileResult.profile) {
        const s = profileResult.profile.stats;
        document.getElementById('userTotalIssues').textContent = s.total;
        document.getElementById('userPendingIssues').textContent = s.pending;
        document.getElementById('userInProgressIssues').textContent = s.inProgress;
        document.getElementById('userResolvedIssues').textContent = s.resolved;
      }
    } else {
      showNotification('error', 'Delete Failed', result.message || 'Failed to delete issue');
    }
  } catch (err) {
    console.error(err);
    showNotification('error', 'Error', 'An error occurred while deleting issue');
  }
}

// Initialize user issue modal handlers on profile page
document.addEventListener('DOMContentLoaded', () => {
  const saveEditBtn = document.getElementById('uEditSaveBtn');
  if (saveEditBtn) saveEditBtn.addEventListener('click', saveUserIssueEdit);

  const cancelEditBtn = document.getElementById('uEditCancelBtn');
  if (cancelEditBtn) cancelEditBtn.addEventListener('click', () => closeUserModal('userEditModal'));

  const confirmDelBtn = document.getElementById('uConfirmDeleteBtn');
  if (confirmDelBtn) confirmDelBtn.addEventListener('click', confirmUserDeleteIssue);

  const cancelDelBtn = document.getElementById('uCancelDeleteBtn');
  if (cancelDelBtn) cancelDelBtn.addEventListener('click', () => closeUserModal('userDeleteModal'));

  // Close modals on backdrop click
  ['userEditModal', 'userDeleteModal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', e => { if (e.target === el) closeUserModal(id); });
  });
});

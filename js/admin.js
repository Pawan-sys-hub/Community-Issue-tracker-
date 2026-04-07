// ===================================
// Admin Dashboard JavaScript
// Backend API Integration
// ===================================

document.addEventListener('DOMContentLoaded', async function () {
  // Check admin access
  if (!requireAdmin()) {
    return;
  }

  // Initialize admin dashboard
  await initAdminDashboard();
  initAdminFilters();
  initAdminModals();
  initAdminActions();

  // Global logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      await logout();
    });
  }

  // Nav toggle
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      navMenu.classList.toggle('active');
    });
  }

  // Refresh button
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      loadAdminDashboard();
      showNotification('success', 'Refreshed', 'Dashboard data has been refreshed');
    });
  }
});

// ===================================
// Initialize Admin Dashboard
// ===================================
async function initAdminDashboard() {
  const currentUser = getCurrentUser();

  // Update admin name and avatar
  if (currentUser) {
    const adminName = document.getElementById('adminName');
    const adminAvatar = document.getElementById('adminAvatar');

    if (adminName) adminName.textContent = currentUser.fullName || currentUser.full_name;
    if (adminAvatar) {
      const name = currentUser.fullName || currentUser.full_name;
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      adminAvatar.textContent = initials;
    }
  }

  // Load dashboard data
  await loadAdminDashboard();
}

// ===================================
// Load Dashboard Data
// ===================================
async function loadAdminDashboard() {
  try {
    // Load stats
    const statsResult = await apiCall(API_CONFIG.endpoints.getStats, 'GET');
    if (statsResult.success && statsResult.stats) {
      const stats = statsResult.stats;

      // Update stat cards
      const statTotal = document.getElementById('statTotal');
      const statPending = document.getElementById('statPending');
      const statInProgress = document.getElementById('statInProgress');
      const statResolved = document.getElementById('statResolved');

      if (statTotal) statTotal.textContent = stats.total;
      if (statPending) statPending.textContent = stats.pending;
      if (statInProgress) statInProgress.textContent = stats.inProgress;
      if (statResolved) statResolved.textContent = stats.resolved;

      // Update sidebar counts
      const sidebarAll = document.getElementById('sidebarAllCount');
      const sidebarPending = document.getElementById('sidebarPendingCount');
      const sidebarInProgress = document.getElementById('sidebarInProgressCount');
      const sidebarResolved = document.getElementById('sidebarResolvedCount');
      const sidebarUsers = document.getElementById('sidebarUsersCount');

      if (sidebarAll) sidebarAll.textContent = stats.total;
      if (sidebarPending) sidebarPending.textContent = stats.pending;
      if (sidebarInProgress) sidebarInProgress.textContent = stats.inProgress;
      if (sidebarResolved) sidebarResolved.textContent = stats.resolved;
      if (sidebarUsers) sidebarUsers.textContent = stats.users;
    }

    // Load issues
    const issuesResult = await apiCall(API_CONFIG.endpoints.getAllIssues, 'GET');

    if (issuesResult.success && issuesResult.issues) {
      const issues = issuesResult.issues;

      // Render issues table
      renderAdminIssuesTable(issues);

      // Calculate monthly issues based on real data
      const thisMonth = new Date().getMonth();
      const monthlyIssues = issues.filter(i => new Date(i.created_at).getMonth() === thisMonth);
      const monthlyIssuesEl = document.getElementById('adminMonthlyIssues');
      if (monthlyIssuesEl) monthlyIssuesEl.textContent = monthlyIssues.length;

      // Random trends for now
      const trendTotal = document.getElementById('trendTotal');
      if (trendTotal) trendTotal.textContent = Math.floor(Math.random() * 20);
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
    showNotification('error', 'Error', 'Failed to load dashboard data');
  }
}

// ===================================
// Render Issues Table
// ===================================
function renderAdminIssuesTable(issues) {
  const tbody = document.getElementById('issuesTableBody');
  const showingCount = document.getElementById('showingCount');
  const totalCount = document.getElementById('totalCount');

  if (!tbody) return;

  if (!issues || issues.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: 3rem;">
          <i class="fas fa-inbox" style="font-size: 3rem; color: var(--text-tertiary);"></i>
          <p style="color: var(--text-tertiary); margin-top: 1rem;">No issues found</p>
        </td>
      </tr>
    `;
    if (showingCount) showingCount.textContent = '0';
    if (totalCount) totalCount.textContent = '0';
    return;
  }

  if (showingCount) showingCount.textContent = issues.length;
  if (totalCount) totalCount.textContent = issues.length;

  tbody.innerHTML = issues.map(issue => {
    const baseUrl = window.location.origin + '/nagriksewa1/api/uploads/';
    const photoHtml = issue.photo
      ? `<a href="${baseUrl}${issue.photo}" target="_blank" title="View photo">
           <img src="${baseUrl}${issue.photo}" alt="Issue photo"
             style="width:48px;height:48px;object-fit:cover;border-radius:6px;border:1px solid #ddd;cursor:pointer;">
         </a>`
      : '<span style="color:var(--text-tertiary);font-size:0.8rem;">No photo</span>';

    return `
    <tr data-id="${issue.id}">
      <td><strong>#${issue.id}</strong></td>
      <td>${issue.userName || 'Unknown'}</td>
      <td>${issue.userPhone || '<span style="color:var(--text-tertiary)">N/A</span>'}</td>
      <td><span class="badge badge-category">${issue.category}</span></td>
      <td>${issue.description.substring(0, 50)}${issue.description.length > 50 ? '...' : ''}</td>
      <td>${issue.location}</td>
      <td>${photoHtml}</td>
      <td>
        <select class="status-select" data-issue-id="${issue.id}" onchange="updateIssueStatus(${issue.id}, this.value)">
          <option value="pending" ${issue.status === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="in-progress" ${issue.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
          <option value="resolved" ${issue.status === 'resolved' ? 'selected' : ''}>Resolved</option>
        </select>
      </td>
      <td>${formatDate(issue.created_at)}</td>
      <td>
        <button class="btn-icon edit-btn" onclick="openEditModal(${issue.id})" title="Edit">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn-icon delete-btn" onclick="openDeleteModal(${issue.id})" title="Delete">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>`;
  }).join('');
}

// ===================================
// Update Issue Status
// ===================================
async function updateIssueStatus(issueId, newStatus) {
  try {
    const result = await apiCall(API_CONFIG.endpoints.updateIssue, 'PUT', {
      issue_id: issueId,
      status: newStatus
    });

    if (result.success) {
      showNotification('success', 'Status Updated', `Issue #${issueId} status changed to ${newStatus.replace('-', ' ')}`);
    } else {
      showNotification('error', 'Update Failed', result.message || 'Failed to update status');
      loadAdminDashboard();
    }
  } catch (error) {
    console.error('Error updating status:', error);
    showNotification('error', 'Error', 'An error occurred while updating status');
  }
}

// ===================================
// Initialize Filters
// ===================================
function initAdminFilters() {
  const categoryFilter = document.getElementById('categoryFilter');
  const statusFilter = document.getElementById('statusFilter');
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');

  const applyFilters = async () => {
    let endpoint = API_CONFIG.endpoints.getAllIssues;
    const params = [];

    if (categoryFilter && categoryFilter.value !== 'all') {
      params.push(`category=${encodeURIComponent(categoryFilter.value)}`);
    }

    if (statusFilter && statusFilter.value !== 'all') {
      params.push(`status=${encodeURIComponent(statusFilter.value)}`);
    }

    if (searchInput && searchInput.value.trim()) {
      params.push(`search=${encodeURIComponent(searchInput.value.trim())}`);
    }

    if (params.length > 0) {
      endpoint += '?' + params.join('&');
    }

    try {
      const result = await apiCall(endpoint, 'GET');
      if (result.success) {
        renderAdminIssuesTable(result.issues || []);
      }
    } catch (error) {
      console.error('Error filtering issues:', error);
    }
  };

  if (categoryFilter) categoryFilter.addEventListener('change', applyFilters);
  if (statusFilter) statusFilter.addEventListener('change', applyFilters);
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyFilters();
      }
    });
  }
  if (searchBtn) searchBtn.addEventListener('click', applyFilters);
}

// ===================================
// Initialize Modals
// ===================================
let currentEditingIssueId = null;
let currentDeletingIssueId = null;

function initAdminModals() {
  const issueModal = document.getElementById('issueModal');
  const deleteModal = document.getElementById('deleteConfirmModal');
  const modalClose = document.getElementById('modalClose');
  const deleteModalClose = document.getElementById('deleteModalClose');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const issueForm = document.getElementById('issueForm');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  if (modalClose) modalClose.addEventListener('click', () => closeModal(issueModal));
  if (deleteModalClose) deleteModalClose.addEventListener('click', () => closeModal(deleteModal));
  if (cancelModalBtn) cancelModalBtn.addEventListener('click', () => closeModal(issueModal));
  if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', () => closeModal(deleteModal));

  window.addEventListener('click', (e) => {
    if (e.target === issueModal) closeModal(issueModal);
    if (e.target === deleteModal) closeModal(deleteModal);
  });

  if (issueForm) {
    issueForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveIssueChanges();
    });
  }

  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener('click', async () => {
      await confirmDeleteIssue();
    });
  }
}

// ===================================
// Modal Functions
// ===================================
async function openEditModal(issueId) {
  try {
    const result = await apiCall(API_CONFIG.endpoints.getAllIssues, 'GET');
    if (!result.success || !result.issues) return;

    const issue = result.issues.find(i => i.id == issueId);
    if (!issue) return;

    currentEditingIssueId = issueId;

    const issueIdEl = document.getElementById('issueId');
    const issueNameEl = document.getElementById('issueName');
    const issuePhoneEl = document.getElementById('issuePhone');
    const issueCategoryEl = document.getElementById('issueCategory');
    const issueDescEl = document.getElementById('issueDescription');
    const issueStatusEl = document.getElementById('issueStatus');
    const issueDateEl = document.getElementById('issueDate');
    const issueLocEl = document.getElementById('issueLocation');
    const issuePhotoDiv = document.getElementById('issuePhotoPreview');

    if (issueIdEl) issueIdEl.value = issue.id;
    if (issueNameEl) issueNameEl.value = issue.userName || issue.name || 'Unknown';
    if (issuePhoneEl) issuePhoneEl.value = issue.userPhone || 'N/A';
    if (issueCategoryEl) issueCategoryEl.value = issue.category;
    if (issueDescEl) issueDescEl.value = issue.description;
    if (issueStatusEl) issueStatusEl.value = issue.status;
    if (issueDateEl) issueDateEl.value = formatDate(issue.created_at);
    if (issueLocEl) issueLocEl.value = issue.location;

    // Show photo preview
    if (issuePhotoDiv) {
      if (issue.photo) {
        const baseUrl = window.location.origin + '/nagriksewa1/api/uploads/';
        issuePhotoDiv.innerHTML = `<a href="${baseUrl}${issue.photo}" target="_blank">
          <img src="${baseUrl}${issue.photo}" alt="Issue photo"
            style="max-width:200px;max-height:150px;border-radius:8px;border:1px solid #ddd;">
        </a>
        <p style="font-size:0.8rem;color:var(--text-secondary);margin-top:0.3rem;">Click to view full image</p>`;
      } else {
        issuePhotoDiv.innerHTML = '<p style="color:var(--text-tertiary);font-size:0.85rem;">No photo submitted</p>';
      }
    }

    const modal = document.getElementById('issueModal');
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  } catch (error) {
    console.error('Error opening edit modal:', error);
  }
}

function openDeleteModal(issueId) {
  currentDeletingIssueId = issueId;
  const modal = document.getElementById('deleteConfirmModal');
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(modal) {
  if (modal) modal.classList.remove('active');
  document.body.style.overflow = '';
  currentEditingIssueId = null;
  currentDeletingIssueId = null;
}

async function saveIssueChanges() {
  const newStatusEl = document.getElementById('issueStatus');
  if (!newStatusEl) return;

  const newStatus = newStatusEl.value;
  await updateIssueStatus(currentEditingIssueId, newStatus);

  closeModal(document.getElementById('issueModal'));
  loadAdminDashboard();
}

async function confirmDeleteIssue() {
  if (!currentDeletingIssueId) return;

  try {
    const result = await apiCall(`${API_CONFIG.endpoints.deleteIssue}?issue_id=${currentDeletingIssueId}`, 'DELETE');

    if (result.success) {
      showNotification('success', 'Issue Deleted', 'Issue has been permanently deleted');
      closeModal(document.getElementById('deleteConfirmModal'));
      loadAdminDashboard();
    } else {
      showNotification('error', 'Delete Failed', result.message || 'Failed to delete issue');
    }
  } catch (error) {
    console.error('Error deleting issue:', error);
    showNotification('error', 'Error', 'An error occurred while deleting issue');
  }
}

// ===================================
// Initialize Actions
// ===================================
function initAdminActions() {
  const userProfile = document.querySelector('.user-profile');
  if (userProfile) {
    userProfile.addEventListener('click', (e) => {
      e.preventDefault();
      const dropdown = userProfile.nextElementSibling;
      if (dropdown) {
        dropdown.classList.toggle('show');
      }
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.user-menu')) {
        const dropdowns = document.querySelectorAll('.dropdown-menu');
        dropdowns.forEach(d => d.classList.remove('show'));
      }
    });
  }
}

// Create notification container
if (!document.getElementById('notificationContainer')) {
  const container = document.createElement('div');
  container.id = 'notificationContainer';
  container.className = 'notification-container';
  document.body.appendChild(container);
}

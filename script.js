class TaskManager {
    constructor() {
        this.currentUser = null;
        this.tasks = [];
        this.currentPage = 1;
        this.tasksPerPage = 5;
        this.currentFilter = {
            priority: 'all',
            status: 'all',
            search: ''
        };
        this.taskToDelete = null;
        
        this.init();
    }

   
    init() {
        this.checkAuth();
        this.bindEvents();
        this.setMinDate();
        this.loadUserData();
        this.render();
    }

    /**
     * Check if user is already logged in from localStorage
     */
    checkAuth() {
        const loggedInUser = localStorage.getItem('currentUser');
        if (loggedInUser) {
            this.currentUser = loggedInUser;
            this.showDashboard();
        }
    }

    /**
     * Set minimum date for due date inputs to today
     */
    setMinDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('task-due-date').min = today;
        document.getElementById('edit-task-due-date').min = today;
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Login
        document.getElementById('login-btn').addEventListener('click', () => this.login());
        document.getElementById('username').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.login();
        });

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());

        // Task Form
        document.getElementById('task-form').addEventListener('submit', (e) => this.createTask(e));

        // Priority buttons
        document.querySelectorAll('.priority-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setPriority(e));
        });

        // Filters
        document.getElementById('filter-priority').addEventListener('change', (e) => {
            this.currentFilter.priority = e.target.value;
            this.currentPage = 1;
            this.renderTasks();
        });

        document.getElementById('filter-status').addEventListener('change', (e) => {
            this.currentFilter.status = e.target.value;
            this.currentPage = 1;
            this.renderTasks();
        });

        document.getElementById('search-tasks').addEventListener('input', (e) => {
            this.currentFilter.search = e.target.value.toLowerCase();
            this.currentPage = 1;
            this.renderTasks();
        });

        // Pagination
        document.getElementById('prev-page').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.renderTasks();
            }
        });

        document.getElementById('next-page').addEventListener('click', () => {
            const totalPages = Math.ceil(this.getFilteredTasks().length / this.tasksPerPage);
            if (this.currentPage < totalPages) {
                this.currentPage++;
                this.renderTasks();
            }
        });

        // Modal controls
        document.getElementById('close-modal').addEventListener('click', () => this.hideModal('task-modal'));
        document.getElementById('close-modal-btn').addEventListener('click', () => this.hideModal('task-modal'));
        document.getElementById('close-edit-modal').addEventListener('click', () => this.hideModal('edit-modal'));
        document.getElementById('edit-modal-btn').addEventListener('click', () => this.showEditModal());
        
        // Edit form
        document.getElementById('edit-task-form').addEventListener('submit', (e) => this.updateTask(e));
        
        // Status toggle buttons
        document.querySelectorAll('.status-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setStatus(e));
        });

        // Delete task
        document.getElementById('delete-task-btn').addEventListener('click', () => this.showConfirmDelete());
        document.getElementById('cancel-delete').addEventListener('click', () => this.hideModal('confirm-modal'));
        document.getElementById('confirm-delete').addEventListener('click', () => this.deleteTask());

        // Close modals on outside click
        window.addEventListener('click', (e) => {
            ['task-modal', 'edit-modal', 'confirm-modal'].forEach(modalId => {
                const modal = document.getElementById(modalId);
                if (e.target === modal) {
                    this.hideModal(modalId);
                }
            });
        });
    }

    /**
     * Handle user login
     */
    login() {
        const usernameInput = document.getElementById('username');
        const username = usernameInput.value.trim();
        
        if (!username) {
            alert('Please enter a username');
            usernameInput.focus();
            return;
        }
        
        // Simple username validation
        if (username.length < 2 || username.length > 20) {
            alert('Username must be between 2 and 20 characters');
            usernameInput.focus();
            return;
        }
        
        // Set current user
        this.currentUser = username;
        
        // Store user in localStorage
        localStorage.setItem('currentUser', username);
        
        // Initialize user's task storage if it doesn't exist
        if (!localStorage.getItem(`tasks_${username}`)) {
            localStorage.setItem(`tasks_${username}`, JSON.stringify([]));
        }
        
        // Load user's tasks
        this.loadUserData();
        
        // Show dashboard
        this.showDashboard();
        
        // Clear login input
        usernameInput.value = '';
    }

    /**
     * Handle user logout
     */
    logout() {
        // Clear current user
        this.currentUser = null;
        this.tasks = [];
        
        // Remove user from localStorage
        localStorage.removeItem('currentUser');
        
        // Show login page
        this.showLogin();
        
        // Clear filters
        this.currentFilter = {
            priority: 'all',
            status: 'all',
            search: ''
        };
        document.getElementById('filter-priority').value = 'all';
        document.getElementById('filter-status').value = 'all';
        document.getElementById('search-tasks').value = '';
    }

    /**
     * Show login page and hide dashboard
     */
    showLogin() {
        document.getElementById('login-section').style.display = 'flex';
        document.getElementById('dashboard-section').style.display = 'none';
    }

    /**
     * Show dashboard and hide login page
     */
    showDashboard() {
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('dashboard-section').style.display = 'block';
        
        // Update user display
        document.getElementById('current-user').textContent = this.currentUser;
        
        // Load and render tasks
        this.loadUserData();
        this.renderTasks();
        this.updateStats();
    }

    /**
     * Load user's tasks from localStorage
     */
    loadUserData() {
        if (!this.currentUser) return;
        
        const userTasks = localStorage.getItem(`tasks_${this.currentUser}`);
        this.tasks = userTasks ? JSON.parse(userTasks) : [];
    }

    /**
     * Save user's tasks to localStorage
     */
    saveUserData() {
        if (!this.currentUser) return;
        localStorage.setItem(`tasks_${this.currentUser}`, JSON.stringify(this.tasks));
    }

    /**
     * Main render function
     */
    render() {
        if (this.currentUser) {
            this.showDashboard();
        } else {
            this.showLogin();
        }
    }

    /**
     * Create a new task
     */
    createTask(e) {
        e.preventDefault();
        
        if (!this.currentUser) {
            alert('Please login first');
            return;
        }
        
        const title = document.getElementById('task-title').value.trim();
        const description = document.getElementById('task-description').value.trim();
        const dueDate = document.getElementById('task-due-date').value;
        const priority = document.getElementById('task-priority').value;
        
        if (!title) {
            alert('Task title is required');
            document.getElementById('task-title').focus();
            return;
        }
        
        const newTask = {
            id: Date.now().toString(),
            title: title,
            description: description,
            dueDate: dueDate || null,
            priority: priority,
            status: 'pending',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        this.tasks.unshift(newTask);
        this.saveUserData();
        
        // Reset form
        document.getElementById('task-form').reset();
        
        // Reset priority to medium
        document.querySelectorAll('.priority-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.priority === 'medium') {
                btn.classList.add('active');
            }
        });
        document.getElementById('task-priority').value = 'medium';
        
        // Render tasks
        this.renderTasks();
        this.updateStats();
    }

    /**
     * Set priority in task form
     */
    setPriority(e) {
        const btn = e.target.closest('.priority-btn');
        if (!btn) return;
        
        const priority = btn.dataset.priority;
        
        // Update UI
        document.querySelectorAll('.priority-btn').forEach(b => {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        
        // Update hidden input
        const formId = btn.closest('form')?.id;
        if (formId === 'task-form') {
            document.getElementById('task-priority').value = priority;
        } else if (formId === 'edit-task-form') {
            document.getElementById('edit-task-priority').value = priority;
        }
    }

    /**
     * Set status in edit form
     */
    setStatus(e) {
        const btn = e.target.closest('.status-btn');
        if (!btn) return;
        
        const status = btn.dataset.status;
        
        // Update UI
        document.querySelectorAll('.status-btn').forEach(b => {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        
        // Update hidden input
        document.getElementById('edit-task-status').value = status;
    }

    /**
     * Get filtered tasks based on current filters
     */
    getFilteredTasks() {
        return this.tasks.filter(task => {
            // Filter by priority
            if (this.currentFilter.priority !== 'all' && task.priority !== this.currentFilter.priority) {
                return false;
            }
            
            // Filter by status
            if (this.currentFilter.status !== 'all' && task.status !== this.currentFilter.status) {
                return false;
            }
            
            // Filter by search
            if (this.currentFilter.search) {
                const searchTerm = this.currentFilter.search.toLowerCase();
                const titleMatch = task.title.toLowerCase().includes(searchTerm);
                const descMatch = task.description.toLowerCase().includes(searchTerm);
                return titleMatch || descMatch;
            }
            
            return true;
        });
    }

    /**
     * Render tasks to the DOM
     */
    renderTasks() {
        const container = document.getElementById('tasks-container');
        const filteredTasks = this.getFilteredTasks();
        
        // Calculate pagination
        const startIndex = (this.currentPage - 1) * this.tasksPerPage;
        const endIndex = startIndex + this.tasksPerPage;
        const tasksToShow = filteredTasks.slice(startIndex, endIndex);
        
        // Update task count display
        document.getElementById('showing-tasks').textContent = tasksToShow.length;
        document.getElementById('total-list-tasks').textContent = filteredTasks.length;
        
        // Update pagination info
        const totalPages = Math.ceil(filteredTasks.length / this.tasksPerPage) || 1;
        document.getElementById('page-info').textContent = `Page ${this.currentPage} of ${totalPages}`;
        
        // Update pagination buttons
        document.getElementById('prev-page').disabled = this.currentPage === 1;
        document.getElementById('next-page').disabled = this.currentPage === totalPages;
        
        // Clear container
        container.innerHTML = '';
        
        // Show empty state if no tasks
        if (tasksToShow.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>No tasks found</h3>
                    <p>${filteredTasks.length === 0 ? 'Create your first task using the form!' : 'Try changing your filters'}</p>
                </div>
            `;
            return;
        }
        
        // Render tasks
        tasksToShow.forEach(task => {
            const taskElement = this.createTaskElement(task);
            container.appendChild(taskElement);
        });
    }

    /**
     * Create a single task element
     */
    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = `task-card priority-${task.priority} ${task.status}`;
        div.dataset.id = task.id;
        
        // Format due date
        let dueDateDisplay = 'No due date';
        if (task.dueDate) {
            const dueDate = new Date(task.dueDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            dueDate.setHours(0, 0, 0, 0);
            
            const diffTime = dueDate - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays === 0) dueDateDisplay = 'Today';
            else if (diffDays === 1) dueDateDisplay = 'Tomorrow';
            else if (diffDays === -1) dueDateDisplay = 'Yesterday';
            else if (diffDays < 0) dueDateDisplay = `${Math.abs(diffDays)} days ago`;
            else dueDateDisplay = `In ${diffDays} days`;
        }
        
        div.innerHTML = `
            <div class="task-header">
                <div class="task-title">${this.escapeHtml(task.title)}</div>
                <div class="task-actions">
                    <button class="task-action-btn toggle-status" title="Toggle Status">
                        <i class="fas fa-${task.status === 'completed' ? 'undo' : 'check'}"></i>
                    </button>
                    <button class="task-action-btn edit-task" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </div>
            <div class="task-meta">
                <div class="task-meta-item">
                    <i class="fas fa-calendar"></i>
                    <span>${dueDateDisplay}</span>
                </div>
                <div class="task-meta-item">
                    <i class="fas fa-flag"></i>
                    <span class="priority-badge ${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                </div>
            </div>
            ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
        `;
        
        // Add event listeners
        div.addEventListener('click', (e) => {
            if (!e.target.closest('.task-action-btn')) {
                this.showTaskDetails(task.id);
            }
        });
        
        div.querySelector('.toggle-status').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleTaskStatus(task.id);
        });
        
        div.querySelector('.edit-task').addEventListener('click', (e) => {
            e.stopPropagation();
            this.showEditModal(task.id);
        });
        
        return div;
    }

    /**
     * Show task details in modal
     */
    showTaskDetails(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;
        
        // Format dates
        const createdDate = new Date(task.createdAt).toLocaleDateString();
        const updatedDate = new Date(task.updatedAt).toLocaleDateString();
        const dueDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set';
        
        // Priority color mapping
        const priorityColors = {
            high: 'red',
            medium: 'orange',
            low: 'green'
        };
        
        // Status text
        const statusText = task.status === 'completed' ? 'Completed' : 'Pending';
        
        // Build task detail HTML
        const content = `
            <div class="task-detail-title">${this.escapeHtml(task.title)}</div>
            <div class="task-detail-meta">
                <div class="detail-item">
                    <label>Priority</label>
                    <div class="value" style="color: ${priorityColors[task.priority]}">
                        <i class="fas fa-flag"></i> ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </div>
                </div>
                <div class="detail-item">
                    <label>Status</label>
                    <div class="value" style="color: ${task.status === 'completed' ? 'green' : 'orange'}">
                        <i class="fas fa-${task.status === 'completed' ? 'check-circle' : 'clock'}"></i> ${statusText}
                    </div>
                </div>
                <div class="detail-item">
                    <label>Due Date</label>
                    <div class="value">
                        <i class="fas fa-calendar"></i> ${dueDate}
                    </div>
                </div>
                <div class="detail-item">
                    <label>Created</label>
                    <div class="value">
                        <i class="fas fa-calendar-plus"></i> ${createdDate}
                    </div>
                </div>
                <div class="detail-item">
                    <label>Last Updated</label>
                    <div class="value">
                        <i class="fas fa-calendar-check"></i> ${updatedDate}
                    </div>
                </div>
                <div class="detail-item">
                    <label>Task ID</label>
                    <div class="value">
                        <i class="fas fa-fingerprint"></i> ${task.id.slice(-8)}
                    </div>
                </div>
            </div>
            <div class="task-detail-description">
                <label>Description</label>
                <div class="value">${task.description ? this.escapeHtml(task.description).replace(/\n/g, '<br>') : '<em>No description provided</em>'}</div>
            </div>
        `;
        
        document.getElementById('modal-task-content').innerHTML = content;
        this.showModal('task-modal');
    }

    /**
     * Show edit task modal
     */
    showEditModal(taskId = null) {
        if (taskId) {
            // Edit existing task
            const task = this.tasks.find(t => t.id === taskId);
            if (!task) return;
            
            // Fill form with task data
            document.getElementById('edit-task-id').value = task.id;
            document.getElementById('edit-task-title').value = task.title;
            document.getElementById('edit-task-description').value = task.description;
            document.getElementById('edit-task-due-date').value = task.dueDate || '';
            document.getElementById('edit-task-priority').value = task.priority;
            document.getElementById('edit-task-status').value = task.status;
            
            // Update priority buttons
            document.querySelectorAll('#edit-task-form .priority-btn').forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.priority === task.priority) {
                    btn.classList.add('active');
                }
            });
            
            // Update status buttons
            document.querySelectorAll('#edit-task-form .status-btn').forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.status === task.status) {
                    btn.classList.add('active');
                }
            });
        }
        
        this.showModal('edit-modal');
    }

    /**
     * Update an existing task
     */
    updateTask(e) {
        e.preventDefault();
        
        const taskId = document.getElementById('edit-task-id').value;
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        
        if (taskIndex === -1) {
            alert('Task not found');
            return;
        }
        
        // Update task
        this.tasks[taskIndex] = {
            ...this.tasks[taskIndex],
            title: document.getElementById('edit-task-title').value.trim(),
            description: document.getElementById('edit-task-description').value.trim(),
            dueDate: document.getElementById('edit-task-due-date').value || null,
            priority: document.getElementById('edit-task-priority').value,
            status: document.getElementById('edit-task-status').value,
            updatedAt: new Date().toISOString()
        };
        
        this.saveUserData();
        this.renderTasks();
        this.updateStats();
        this.hideModal('edit-modal');
        
        // Show success message
        this.showNotification('Task updated successfully!');
    }

    /**
     * Toggle task status between pending and completed
     */
    toggleTaskStatus(taskId) {
        const taskIndex = this.tasks.findIndex(t => t.id === taskId);
        if (taskIndex === -1) return;
        
        this.tasks[taskIndex].status = this.tasks[taskIndex].status === 'completed' ? 'pending' : 'completed';
        this.tasks[taskIndex].updatedAt = new Date().toISOString();
        
        this.saveUserData();
        this.renderTasks();
        this.updateStats();
        
        // Show notification
        const status = this.tasks[taskIndex].status === 'completed' ? 'completed' : 'pending';
        this.showNotification(`Task marked as ${status}`);
    }

    /**
     * Show confirmation modal for deletion
     */
    showConfirmDelete(taskId = null) {
        if (taskId) {
            this.taskToDelete = taskId;
        }
        this.showModal('confirm-modal');
    }

    /**
     * Delete a task
     */
    deleteTask() {
        if (!this.taskToDelete) return;
        
        const taskIndex = this.tasks.findIndex(t => t.id === this.taskToDelete);
        if (taskIndex === -1) {
            this.hideModal('confirm-modal');
            return;
        }
        
        const taskTitle = this.tasks[taskIndex].title;
        this.tasks.splice(taskIndex, 1);
        this.saveUserData();
        
        this.hideModal('confirm-modal');
        this.renderTasks();
        this.updateStats();
        
        // Show notification
        this.showNotification(`Task "${taskTitle}" deleted`);
        this.taskToDelete = null;
    }

    /**
     * Update statistics
     */
    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.status === 'completed').length;
        const pending = total - completed;
        
        document.getElementById('total-tasks').textContent = total;
        document.getElementById('completed-tasks').textContent = completed;
        document.getElementById('pending-tasks').textContent = pending;
    }

    /**
     * Show a modal
     */
    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
    }

    /**
     * Hide a modal
     */
    hideModal(modalId) {
        document.getElementById(modalId).classList.remove('show');
    }

    /**
     * Show notification message
     */
    showNotification(message, type = 'success') {
        // Remove existing notification
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
            <span>${message}</span>
        `;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#d4edda' : '#f8d7da'};
            color: ${type === 'success' ? '#155724' : '#721c24'};
            padding: 15px 20px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            gap: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        
        // Add keyframe animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(notification);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});



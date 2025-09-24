// Simple Study Planner Application
// Created for internship project

class StudyPlanner {
    constructor() {
        // Load user data from browser storage
        this.users = JSON.parse(localStorage.getItem('studyPlannerUsers')) || {};
        this.currentUser = null;
        this.tasks = [];
        this.goals = [];
        this.currentDate = new Date();
        this.currentView = 'dashboard';
        this.editingTask = null;
        this.editingGoal = null;
        this.activities = [];
        // Default app/user settings
        this.settings = {
            notifications: true,
            studyStreak: 0,
            lastStudyDate: null,
            theme: '' // '', 'light', or 'dark'
        };
        
        this.init();
    }

    // Theme handling
    setTheme(mode) { // 'dark' | 'light'
        if (mode === 'dark') {
            document.body.setAttribute('data-theme', 'dark');
        } else if (mode === 'light') {
            document.body.setAttribute('data-theme', 'light');
        } else {
            document.body.removeAttribute('data-theme');
        }
        // Persist to localStorage and settings if logged in
        localStorage.setItem('theme', mode);
        if (this.currentUser) {
            this.settings.theme = mode;
            this.currentUser.settings = { ...this.currentUser.settings, theme: mode };
            this.saveUserData();
        }
        this.syncDarkModeCheckbox();
    }

    applySavedTheme() {
        let saved = null;
        // Priority: user settings -> localStorage -> system
        if (this.currentUser && this.currentUser.settings && this.currentUser.settings.theme) {
            saved = this.currentUser.settings.theme;
        } else {
            saved = localStorage.getItem('theme');
        }
        if (saved === 'dark' || saved === 'light') {
            this.setTheme(saved);
        } else {
            // No explicit theme; remove attribute to use default + prefers-color-scheme
            document.body.removeAttribute('data-theme');
        }
        this.syncDarkModeCheckbox();
    }

    syncDarkModeCheckbox() {
        const cb = document.getElementById('darkMode');
        if (!cb) return;
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        cb.checked = isDark;
    }

    init() {
        this.checkAuthStatus();
        this.applySavedMotionMode();
        this.applySavedTheme();
        this.setupEventListeners();

        if (this.currentUser) {
            // User is already authenticated; restore main app view
            this.loadUserData();
            this.showMainApp();
            this.setupMainAppEventListeners();
            // Apply theme stored in settings/localStorage now that DOM is ready
            this.applySavedTheme();
            this.updateStats();
            this.checkReminders();
            this.updateStudyStreak();
            this.switchTab('dashboard');
            // Preload profile info so it's ready when you open the tab
            this.loadProfile();
        } else {
            // Not logged in; show landing page
            this.showHomeContainer();
        }
    }

    // Authentication Methods
    checkAuthStatus() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
        }
    }

    showHomeContainer() {
        document.getElementById('homeContainer').style.display = 'block';
        document.getElementById('authContainer').style.display = 'none';
        document.getElementById('mainApp').style.display = 'none';
    }

    showAuthContainer() {
        document.getElementById('homeContainer').style.display = 'none';
        document.getElementById('authContainer').style.display = 'block';
        document.getElementById('mainApp').style.display = 'none';
    }

    showMainApp() {
        document.getElementById('homeContainer').style.display = 'none';
        document.getElementById('authContainer').style.display = 'none';
        document.getElementById('mainApp').style.display = 'block';
        this.updateUserDisplay();
    }

    register(userData) {
        const userId = Date.now().toString();
        const user = {
            id: userId,
            email: userData.email,
            password: this.hashPassword(userData.password),
            firstName: userData.firstName,
            lastName: userData.lastName,
            studentId: userData.studentId || '',
            year: userData.year || '',
            department: userData.department || '',
            college: userData.college || '',
            createdAt: new Date(),
            tasks: [],
            goals: [],
            settings: { ...this.settings },
            activities: []
        };

        this.users[userData.email] = user;
        localStorage.setItem('studyPlannerUsers', JSON.stringify(this.users));
        // Do NOT auto-login. Ask user to sign in explicitly.
        this.showNotification('Account created successfully! Please sign in to continue.', 'success');
        this.showAuthContainer();
        this.showLoginForm();
    }

    login(email, password) {
        const user = this.users[email];
        if (user && this.verifyPassword(password, user.password)) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.loadUserData();
            this.addActivity('login', 'Logged in to account');
            this.showNotification('Welcome back!', 'success');
            this.showMainApp();
            this.setupMainAppEventListeners();
            // Prepare profile display
            this.loadProfile();
            // Apply theme preference on login
            this.applySavedTheme();
            return true;
        }
        return false;
    }

    logout() {
        this.saveUserData();
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        this.addActivity('logout', 'Logged out of account');
        this.showAuthContainer();
        this.showNotification('Logged out successfully', 'info');
    }

    hashPassword(password) {
        // Simple hash for demo - in production use proper hashing
        return btoa(password + 'studyplanner_salt');
    }

    verifyPassword(password, hash) {
        return this.hashPassword(password) === hash;
    }

    loadUserData() {
        if (this.currentUser) {
            this.tasks = this.currentUser.tasks || [];
            this.goals = this.currentUser.goals || [];
            // Merge saved settings if present, otherwise keep defaults
            if (this.currentUser.settings) {
                this.settings = { ...this.settings, ...this.currentUser.settings };
            } else {
                this.currentUser.settings = { ...this.settings };
            }
            this.activities = this.currentUser.activities || [];
        }
    }

    saveUserData() {
        if (this.currentUser) {
            this.currentUser.tasks = this.tasks;
            this.currentUser.goals = this.goals;
            this.currentUser.settings = this.settings;
            this.currentUser.activities = this.activities;
            
            this.users[this.currentUser.email] = this.currentUser;
            localStorage.setItem('studyPlannerUsers', JSON.stringify(this.users));
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        }
    }

    updateUserDisplay() {
        if (this.currentUser) {
            document.getElementById('userName').textContent = 
                `${this.currentUser.firstName} ${this.currentUser.lastName}`;
            document.getElementById('userRole').textContent = 
                `${this.currentUser.department || 'Student'} - ${this.currentUser.year || 'N/A'}`;
        }
    }

    // Profile Page Methods
    loadProfile() {
        if (!this.currentUser) return;
        // Basic info
        const fullName = `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim();
        document.getElementById('profileFullName').textContent = fullName || '-';
        document.getElementById('profileEmail').textContent = this.currentUser.email || '-';
        document.getElementById('profileStudentId').textContent = this.currentUser.studentId || '-';
        document.getElementById('profileDepartment').textContent = this.currentUser.department || '-';
        document.getElementById('profileYear').textContent = this.currentUser.year || '-';
        document.getElementById('profileCollege').textContent = this.currentUser.college || '-';

        // Stats
        document.getElementById('profileTotalTasks').textContent = this.tasks.length;
        document.getElementById('profileCompletedTasks').textContent = this.tasks.filter(t => t.status === 'completed').length;
        document.getElementById('profileActiveGoals').textContent = this.goals.length;
        if (!this.settings) this.settings = { studyStreak: 0 };
        document.getElementById('profileStudyStreak').textContent = this.settings.studyStreak || 0;
    }

    openProfileModal() {
        if (!this.currentUser) return;
        document.getElementById('editFirstName').value = this.currentUser.firstName || '';
        document.getElementById('editLastName').value = this.currentUser.lastName || '';
        document.getElementById('editStudentId').value = this.currentUser.studentId || '';
        document.getElementById('editYear').value = this.currentUser.year || '';
        document.getElementById('editDepartment').value = this.currentUser.department || '';
        document.getElementById('editCollege').value = this.currentUser.college || '';
        document.getElementById('profileModal').classList.add('active');
    }

    saveProfile() {
        if (!this.currentUser) return;
        this.currentUser.firstName = document.getElementById('editFirstName').value;
        this.currentUser.lastName = document.getElementById('editLastName').value;
        this.currentUser.studentId = document.getElementById('editStudentId').value;
        this.currentUser.year = document.getElementById('editYear').value;
        this.currentUser.department = document.getElementById('editDepartment').value;
        this.currentUser.college = document.getElementById('editCollege').value;
        this.saveUserData();
        this.updateUserDisplay();
        this.loadProfile();
        this.addActivity('profile_updated', 'Profile information updated');
        this.closeModal('profileModal');
        this.showNotification('Profile updated successfully!', 'success');
    }

    addActivity(type, description, data = {}) {
        const activity = {
            id: Date.now().toString(),
            type,
            description,
            data,
            timestamp: new Date()
        };
        
        this.activities.unshift(activity);
        if (this.activities.length > 50) {
            this.activities = this.activities.slice(0, 50);
        }
        
        this.saveUserData();
    }

    // Event Listeners
    setupEventListeners() {
        // Home page navigation
        document.getElementById('homeLoginBtn')?.addEventListener('click', () => {
            this.showAuthContainer();
            this.showLoginForm();
        });

        document.getElementById('homeRegisterBtn')?.addEventListener('click', () => {
            this.showAuthContainer();
            this.showRegisterForm();
        });

        document.getElementById('heroGetStarted')?.addEventListener('click', () => {
            this.showAuthContainer();
            this.showRegisterForm();
        });

        document.getElementById('heroLearnMore')?.addEventListener('click', () => {
            document.querySelector('.features-section').scrollIntoView({ behavior: 'smooth' });
        });

        document.getElementById('ctaGetStarted')?.addEventListener('click', () => {
            this.showAuthContainer();
            this.showRegisterForm();
        });

        document.getElementById('ctaLogin')?.addEventListener('click', () => {
            this.showAuthContainer();
            this.showLoginForm();
        });

        // Back to home navigation
        document.getElementById('backToHomeFromLogin')?.addEventListener('click', () => {
            this.showHomeContainer();
        });

        document.getElementById('backToHomeFromRegister')?.addEventListener('click', () => {
            this.showHomeContainer();
        });

        // Logo clicks to go home
        document.getElementById('mainAppLogo')?.addEventListener('click', () => {
            this.showHomeContainer();
        });

        document.getElementById('mainAppLogoHeader')?.addEventListener('click', () => {
            this.showHomeContainer();
        });

        // Authentication event listeners
        document.getElementById('showRegister')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterForm();
        });

        document.getElementById('showLogin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginForm();
        });

        document.getElementById('loginFormElement')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById('registerFormElement')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        // Password visibility toggles
        document.getElementById('toggleLoginPassword')?.addEventListener('click', () => {
            this.togglePassword('loginPassword', 'toggleLoginPassword');
        });
        document.getElementById('toggleRegisterPassword')?.addEventListener('click', () => {
            this.togglePassword('registerPassword', 'toggleRegisterPassword');
        });
        document.getElementById('toggleConfirmPassword')?.addEventListener('click', () => {
            this.togglePassword('confirmPassword', 'toggleConfirmPassword');
        });

        // Clear input error state on user input
        ['loginEmail', 'loginPassword', 'firstName', 'lastName', 'registerEmail', 'registerPassword', 'confirmPassword']
            .forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.addEventListener('input', () => el.classList.remove('input-error'));
                    el.addEventListener('change', () => el.classList.remove('input-error'));
                }
            });

        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-menu')) {
                document.getElementById('userDropdown')?.classList.remove('active');
            }
        });

        // Load profile data when navigating to the Profile tab
        const profileTabBtn = document.querySelector('[data-tab="profile"]');
        profileTabBtn?.addEventListener('click', () => {
            if (this.currentUser) {
                this.loadProfile();
                this.syncDarkModeCheckbox();
            }
        });
    }

    setupMainAppEventListeners() {
        // User menu
        document.getElementById('userMenuBtn')?.addEventListener('click', () => {
            this.toggleUserMenu();
        });

        document.getElementById('logoutBtn')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.logout();
        });

        document.getElementById('profileBtn')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchTab('profile');
            this.toggleUserMenu();
        });

        // Profile management
        document.getElementById('editProfileBtn')?.addEventListener('click', () => {
            this.openProfileModal();
        });

        document.getElementById('profileForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveProfile();
        });

        document.getElementById('closeProfileModal')?.addEventListener('click', () => {
            this.closeModal('profileModal');
        });

        // Theme toggle in Profile > Account Settings
        const darkToggle = document.getElementById('darkMode');
        if (darkToggle && !darkToggle._wired) {
            darkToggle._wired = true;
            darkToggle.addEventListener('change', (e) => {
                const isDark = e.target.checked;
                this.setTheme(isDark ? 'dark' : 'light');
            });
            // Initialize checkbox state to reflect current theme
            this.syncDarkModeCheckbox();
        }

        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = btn.dataset.tab || e.currentTarget?.dataset?.tab;
                if (tab) this.switchTab(tab);
            });
        });

        // Quick task form
        document.getElementById('quickTaskForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addQuickTask();
        });

        // Task management
        document.getElementById('addTaskBtn')?.addEventListener('click', () => {
            this.openTaskModal();
        });
        
        document.getElementById('taskForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTask();
        });

        // Goal management
        document.getElementById('addGoalBtn')?.addEventListener('click', () => {
            this.openGoalModal();
        });
        
        document.getElementById('goalForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveGoal();
        });

        // Modal controls
        document.getElementById('closeModal')?.addEventListener('click', () => {
            this.closeModal('taskModal');
        });
        
        document.getElementById('closeGoalModal')?.addEventListener('click', () => {
            this.closeModal('goalModal');
        });

        document.getElementById('cancelTask')?.addEventListener('click', () => {
            this.closeModal('taskModal');
        });
        
        document.getElementById('cancelGoal')?.addEventListener('click', () => {
            this.closeModal('goalModal');
        });

        document.getElementById('cancelProfileEdit')?.addEventListener('click', () => {
            this.closeModal('profileModal');
        });

        // Calendar navigation
        document.getElementById('prevMonth')?.addEventListener('click', () => {
            this.navigateMonth(-1);
        });
        
        document.getElementById('nextMonth')?.addEventListener('click', () => {
            this.navigateMonth(1);
        });

        // Filters
        document.getElementById('taskFilter')?.addEventListener('change', () => {
            this.filterTasks();
        });
        
        document.getElementById('subjectFilter')?.addEventListener('change', () => {
            this.filterTasks();
        });

        // Analytics time range
        document.querySelectorAll('[data-range]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.updateAnalytics(e.target.dataset.range);
            });
        });
    }

    // Tab Management
    switchTab(tabName) {
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(tabName).classList.add('active');
        
        this.currentTab = tabName;
        
        switch(tabName) {
            case 'dashboard':
                this.loadDashboard();
                break;
            case 'tasks':
                this.loadTasks();
                break;
            case 'calendar':
                this.loadCalendar();
                break;
            case 'goals':
                this.loadGoals();
                break;
            case 'analytics':
                this.loadAnalytics();
                break;
            case 'profile':
                this.loadProfile();
                break;
        }
    }

    // Task Management
    addQuickTask() {
        const title = document.getElementById('quickTaskTitle').value;
        const subject = document.getElementById('quickTaskSubject').value;
        const priority = document.getElementById('quickTaskPriority').value;
        const dueDate = document.getElementById('quickTaskDue').value;

        if (!title || !subject || !dueDate) {
            this.showNotification('Please fill all required fields', 'error');
            return;
        }

        const task = {
            id: Date.now().toString(),
            title,
            subject,
            priority,
            dueDate: new Date(dueDate),
            status: 'pending',
            createdAt: new Date(),
            description: ''
        };

        this.tasks.push(task);
        this.addActivity('task_created', `Created task: ${title}`);
        this.saveToStorage();
        this.showNotification('Task added successfully!', 'success');
        
        document.getElementById('quickTaskForm').reset();
        this.loadDashboard();
        this.updateStats();
    }

    openTaskModal(task = null) {
        this.editingTask = task;
        const modal = document.getElementById('taskModal');
        const title = document.getElementById('modalTitle');
        
        if (task) {
            title.textContent = 'Edit Task';
            this.populateTaskForm(task);
        } else {
            title.textContent = 'Add New Task';
            document.getElementById('taskForm').reset();
        }
        
        modal.classList.add('active');
    }

    populateTaskForm(task) {
        document.getElementById('taskTitle').value = task.title;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskSubject').value = task.subject;
        document.getElementById('taskPriority').value = task.priority;
        document.getElementById('taskDueDate').value = this.formatDateForInput(task.dueDate);
        document.getElementById('taskEstimatedTime').value = task.estimatedTime || '';
        document.getElementById('taskStatus').value = task.status;
    }

    saveTask() {
        const title = document.getElementById('taskTitle').value;
        const description = document.getElementById('taskDescription').value;
        const subject = document.getElementById('taskSubject').value;
        const priority = document.getElementById('taskPriority').value;
        const dueDate = document.getElementById('taskDueDate').value;
        const estimatedTime = document.getElementById('taskEstimatedTime').value;
        const status = document.getElementById('taskStatus').value;

        if (!title || !subject || !dueDate) {
            this.showNotification('Please fill all required fields', 'error');
            return;
        }

        const taskData = {
            title,
            description,
            subject,
            priority,
            dueDate: new Date(dueDate),
            estimatedTime: parseFloat(estimatedTime) || 0,
            status
        };

        if (this.editingTask) {
            const index = this.tasks.findIndex(t => t.id === this.editingTask.id);
            this.tasks[index] = { ...this.editingTask, ...taskData };
            this.showNotification('Task updated successfully!', 'success');
        } else {
            const task = {
                id: Date.now().toString(),
                createdAt: new Date(),
                ...taskData
            };
            this.tasks.push(task);
            this.showNotification('Task created successfully!', 'success');
        }

        this.saveToStorage();
        this.closeModal('taskModal');
        this.loadTasks();
        this.updateStats();
    }

    deleteTask(taskId) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== taskId);
            this.saveToStorage();
            this.showNotification('Task deleted successfully!', 'success');
            this.loadTasks();
            this.updateStats();
        }
    }

    toggleTaskStatus(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.status = task.status === 'completed' ? 'pending' : 'completed';
            if (task.status === 'completed') {
                task.completedAt = new Date();
                this.updateStudyStreak();
            }
            this.saveToStorage();
            this.loadTasks();
            this.updateStats();
        }
    }

    // Dashboard
    loadDashboard() {
        this.loadTodayTasks();
        this.loadUpcomingDeadlines();
        this.updateProgressCircles();
    }

    loadTodayTasks() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayTasks = this.tasks.filter(task => {
            const taskDate = new Date(task.dueDate);
            return taskDate >= today && taskDate < tomorrow;
        });

        const container = document.getElementById('todayTasksList');
        container.innerHTML = todayTasks.length === 0 
            ? '<p class="no-tasks">No tasks for today</p>'
            : todayTasks.map(task => this.createTaskElement(task)).join('');
    }

    loadUpcomingDeadlines() {
        const now = new Date();
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);

        const upcomingTasks = this.tasks
            .filter(task => {
                const taskDate = new Date(task.dueDate);
                return taskDate > now && taskDate <= nextWeek && task.status !== 'completed';
            })
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5);

        const container = document.getElementById('upcomingDeadlines');
        container.innerHTML = upcomingTasks.length === 0
            ? '<p class="no-deadlines">No upcoming deadlines</p>'
            : upcomingTasks.map(task => `
                <div class="deadline-item ${task.priority}-priority">
                    <div class="deadline-content">
                        <div class="deadline-title">${task.title}</div>
                        <div class="deadline-meta">${task.subject} • ${this.formatDate(task.dueDate)}</div>
                    </div>
                </div>
            `).join('');
    }

    updateProgressCircles() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.status === 'completed').length;
        const dailyProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

        this.updateProgressCircle(document.querySelector('.progress-circle'), dailyProgress);
    }

    updateProgressCircle(element, percentage) {
        const circle = element;
        const text = circle.querySelector('.progress-text');
        
        circle.style.background = `conic-gradient(#4f46e5 ${percentage * 3.6}deg, #e5e7eb 0deg)`;
        text.textContent = `${Math.round(percentage)}%`;
    }

    // Tasks Page
    loadTasks() {
        this.filterTasks();
    }

    filterTasks() {
        const statusFilter = document.getElementById('taskFilter').value;
        const subjectFilter = document.getElementById('subjectFilter').value;

        let filteredTasks = this.tasks;

        if (statusFilter !== 'all') {
            if (statusFilter === 'overdue') {
                const now = new Date();
                filteredTasks = filteredTasks.filter(task => 
                    new Date(task.dueDate) < now && task.status !== 'completed'
                );
            } else {
                filteredTasks = filteredTasks.filter(task => task.status === statusFilter);
            }
        }

        if (subjectFilter !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.subject === subjectFilter);
        }

        const container = document.getElementById('tasksList');
        container.innerHTML = filteredTasks.length === 0
            ? '<p class="no-tasks">No tasks found</p>'
            : filteredTasks.map(task => this.createTaskElement(task, true)).join('');
    }

    createTaskElement(task, showActions = false) {
        const isOverdue = new Date(task.dueDate) < new Date() && task.status !== 'completed';
        
        return `
            <div class="task-item ${task.priority}-priority ${task.status} ${isOverdue ? 'overdue' : ''}">
                <input type="checkbox" class="task-checkbox" 
                       ${task.status === 'completed' ? 'checked' : ''} 
                       onchange="planner.toggleTaskStatus('${task.id}')">
                <div class="task-content">
                    <div class="task-title">${task.title}</div>
                    <div class="task-meta">
                        <span>${task.subject}</span>
                        <span>${this.formatDate(task.dueDate)}</span>
                        <span class="priority-badge ${task.priority}">${task.priority}</span>
                    </div>
                </div>
                ${showActions ? `
                    <div class="task-actions">
                        <button onclick="planner.openTaskModal(planner.tasks.find(t => t.id === '${task.id}'))" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="planner.deleteTask('${task.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }

    // Calendar
    loadCalendar() {
        this.renderCalendar();
    }

    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        document.getElementById('currentMonth').textContent = 
            new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());

        const calendarGrid = document.getElementById('calendarGrid');
        calendarGrid.innerHTML = '';

        // Add day headers
        const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        dayHeaders.forEach(day => {
            const dayHeader = document.createElement('div');
            dayHeader.className = 'calendar-header-day';
            dayHeader.textContent = day;
            calendarGrid.appendChild(dayHeader);
        });

        // Add calendar days
        for (let i = 0; i < 42; i++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + i);
            
            const dayElement = this.createCalendarDay(currentDate, month);
            calendarGrid.appendChild(dayElement);
        }
    }

    createCalendarDay(date, currentMonth) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        
        if (date.getMonth() !== currentMonth) {
            dayElement.classList.add('other-month');
        }
        
        if (this.isToday(date)) {
            dayElement.classList.add('today');
        }

        const dayTasks = this.getTasksForDate(date);
        
        dayElement.innerHTML = `
            <div class="day-number">${date.getDate()}</div>
            <div class="day-tasks">
                ${dayTasks.map(task => `
                    <div class="day-task ${task.priority}-priority ${task.status}">
                        ${task.title}
                    </div>
                `).join('')}
            </div>
        `;

        return dayElement;
    }

    getTasksForDate(date) {
        return this.tasks.filter(task => {
            const taskDate = new Date(task.dueDate);
            return taskDate.toDateString() === date.toDateString();
        });
    }

    navigateMonth(direction) {
        this.currentDate.setMonth(this.currentDate.getMonth() + direction);
        this.renderCalendar();
    }

    // Goals Management
    loadGoals() {
        const container = document.getElementById('goalsList');
        container.innerHTML = this.goals.length === 0
            ? '<p class="no-goals">No goals set yet</p>'
            : this.goals.map(goal => this.createGoalElement(goal)).join('');
    }

    openGoalModal(goal = null) {
        this.editingGoal = goal;
        const modal = document.getElementById('goalModal');
        const title = document.getElementById('goalModalTitle');
        
        if (goal) {
            title.textContent = 'Edit Goal';
            this.populateGoalForm(goal);
        } else {
            title.textContent = 'Add New Goal';
            document.getElementById('goalForm').reset();
        }
        
        modal.classList.add('active');
    }

    populateGoalForm(goal) {
        document.getElementById('goalTitle').value = goal.title;
        document.getElementById('goalDescription').value = goal.description || '';
        document.getElementById('goalType').value = goal.type;
        document.getElementById('goalTarget').value = goal.target;
        document.getElementById('goalDeadline').value = this.formatDateForInput(goal.deadline);
    }

    saveGoal() {
        const title = document.getElementById('goalTitle').value;
        const description = document.getElementById('goalDescription').value;
        const type = document.getElementById('goalType').value;
        const target = parseInt(document.getElementById('goalTarget').value);
        const deadline = document.getElementById('goalDeadline').value;

        if (!title || !target) {
            this.showNotification('Please fill all required fields', 'error');
            return;
        }

        const goalData = {
            title,
            description,
            type,
            target,
            deadline: deadline ? new Date(deadline) : null,
            progress: 0
        };

        if (this.editingGoal) {
            const index = this.goals.findIndex(g => g.id === this.editingGoal.id);
            this.goals[index] = { ...this.editingGoal, ...goalData };
            this.showNotification('Goal updated successfully!', 'success');
        } else {
            const goal = {
                id: Date.now().toString(),
                createdAt: new Date(),
                ...goalData
            };
            this.goals.push(goal);
            this.showNotification('Goal created successfully!', 'success');
        }

        this.saveToStorage();
        this.closeModal('goalModal');
        this.loadGoals();
    }

    createGoalElement(goal) {
        const progressPercentage = (goal.progress / goal.target) * 100;
        
        return `
            <div class="goal-item">
                <div class="goal-header">
                    <div>
                        <div class="goal-title">${goal.title}</div>
                        <div class="goal-type">${goal.type}</div>
                    </div>
                    <div class="goal-actions">
                        <button onclick="planner.openGoalModal(planner.goals.find(g => g.id === '${goal.id}'))" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="planner.deleteGoal('${goal.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="goal-progress">
                    <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width: ${progressPercentage}%"></div>
                    </div>
                    <div class="goal-progress-text">
                        <span>${goal.progress} / ${goal.target}</span>
                        <span>${Math.round(progressPercentage)}%</span>
                    </div>
                </div>
                ${goal.description ? `<p class="goal-description">${goal.description}</p>` : ''}
            </div>
        `;
    }

    deleteGoal(goalId) {
        if (confirm('Are you sure you want to delete this goal?')) {
            this.goals = this.goals.filter(g => g.id !== goalId);
            this.saveToStorage();
            this.showNotification('Goal deleted successfully!', 'success');
            this.loadGoals();
        }
    }

    // Analytics
    loadAnalytics() {
        this.updateAnalytics('week');
    }

    updateAnalytics(range) {
        document.querySelectorAll('[data-range]').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`[data-range="${range}"]`).classList.add('active');
        
        this.updateStreakDisplay();
        this.updateProductivityTimeline(range);
    }

    updateStreakDisplay() {
        document.getElementById('streakNumber').textContent = this.settings.studyStreak;
    }

    updateProductivityTimeline(range) {
        const container = document.getElementById('productivityTimeline');
        const completedTasks = this.tasks.filter(t => t.status === 'completed' && t.completedAt);
        
        const timelineItems = completedTasks
            .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
            .slice(0, 10)
            .map(task => `
                <div class="timeline-item">
                    <div class="timeline-date">${this.formatDate(task.completedAt)}</div>
                    <div class="timeline-content">Completed: ${task.title}</div>
                </div>
            `);

        container.innerHTML = timelineItems.length === 0
            ? '<p class="no-activity">No recent activity</p>'
            : timelineItems.join('');
    }

    // Utility Functions
    updateStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(t => t.status === 'completed').length;
        
        document.getElementById('totalTasks').textContent = totalTasks;
        document.getElementById('completedTasks').textContent = completedTasks;
        document.getElementById('studyStreak').textContent = this.settings.studyStreak;
    }

    updateStudyStreak() {
        const today = new Date().toDateString();
        const lastStudyDate = this.settings.lastStudyDate;
        
        if (lastStudyDate !== today) {
            const completedToday = this.tasks.some(task => 
                task.status === 'completed' && 
                task.completedAt && 
                new Date(task.completedAt).toDateString() === today
            );
            
            if (completedToday) {
                if (lastStudyDate === new Date(Date.now() - 86400000).toDateString()) {
                    this.settings.studyStreak++;
                } else {
                    this.settings.studyStreak = 1;
                }
                this.settings.lastStudyDate = today;
                this.saveToStorage();
            }
        }
    }

    checkReminders() {
        if (!this.settings.notifications) return;

        const now = new Date();
        const upcomingTasks = this.tasks.filter(task => {
            const taskDate = new Date(task.dueDate);
            const timeDiff = taskDate - now;
            return timeDiff > 0 && timeDiff <= 3600000 && task.status !== 'completed'; // 1 hour
        });

        upcomingTasks.forEach(task => {
            this.showNotification(`Reminder: ${task.title} is due soon!`, 'warning');
        });
    }

    showNotification(message, type = 'info') {
        const container = document.getElementById('notificationContainer');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        notification.innerHTML = `
            <i class="notification-icon ${icons[type]}"></i>
            <div class="notification-content">
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        container.appendChild(notification);

        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
        this.editingTask = null;
        this.editingGoal = null;
    }

    // Authentication UI Methods
    showLoginForm() {
        document.getElementById('loginForm').classList.add('active');
        document.getElementById('registerForm').classList.remove('active');
        // Autofocus email input after render
        setTimeout(() => document.getElementById('loginEmail')?.focus(), 0);
    }

    showRegisterForm() {
        document.getElementById('loginForm').classList.remove('active');
        document.getElementById('registerForm').classList.add('active');
        // Autofocus first name after render
        setTimeout(() => document.getElementById('firstName')?.focus(), 0);
    }

    // Utility: toggle password visibility and update icon
    togglePassword(inputId, btnId) {
        const input = document.getElementById(inputId);
        const btn = document.getElementById(btnId);
        if (!input || !btn) return;
        const icon = btn.querySelector('i');
        if (input.type === 'password') {
            input.type = 'text';
            if (icon) {
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            }
            btn.setAttribute('aria-label', 'Hide password');
        } else {
            input.type = 'password';
            if (icon) {
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
            btn.setAttribute('aria-label', 'Show password');
        }
    }

    // Utility: apply tiny shake to an element by id
    applyShake(elementId) {
        const el = document.getElementById(elementId);
        if (!el) return;
        el.classList.remove('shake'); // restart if present
        // force reflow
        void el.offsetWidth;
        el.classList.add('shake');
        setTimeout(() => el.classList.remove('shake'), 450);
    }

    // Motion mode helpers (persist across sessions)
    setMotionMode(mode) {
        document.body.classList.remove('motion-calm', 'motion-fast');
        if (mode === 'calm' || mode === 'fast') {
            document.body.classList.add(`motion-${mode}`);
        }
        localStorage.setItem('motionMode', mode || '');
    }

    applySavedMotionMode() {
        const saved = localStorage.getItem('motionMode');
        if (saved) this.setMotionMode(saved);
    }

    handleLogin() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        if (!email || !password) {
            this.showNotification('Please fill in all fields', 'error');
            if (!email) document.getElementById('loginEmail')?.classList.add('input-error');
            if (!password) document.getElementById('loginPassword')?.classList.add('input-error');
            this.applyShake('loginForm');
            return;
        }

        if (this.login(email, password)) {
            document.getElementById('loginFormElement').reset();
        } else {
            this.showNotification('Invalid email or password', 'error');
            document.getElementById('loginEmail')?.classList.add('input-error');
            document.getElementById('loginPassword')?.classList.add('input-error');
            this.applyShake('loginForm');
        }
    }

    handleRegister() {
        const formData = {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            email: document.getElementById('registerEmail').value,
            password: document.getElementById('registerPassword').value,
            confirmPassword: document.getElementById('confirmPassword').value,
            studentId: document.getElementById('studentId').value,
            year: document.getElementById('year').value,
            department: document.getElementById('department').value,
            college: document.getElementById('college').value
        };

        // Validation
        if (!formData.firstName || !formData.lastName || !formData.email || !formData.password) {
            this.showNotification('Please fill in all required fields', 'error');
            if (!formData.firstName) document.getElementById('firstName')?.classList.add('input-error');
            if (!formData.lastName) document.getElementById('lastName')?.classList.add('input-error');
            if (!formData.email) document.getElementById('registerEmail')?.classList.add('input-error');
            if (!formData.password) document.getElementById('registerPassword')?.classList.add('input-error');
            this.applyShake('registerForm');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            this.showNotification('Passwords do not match', 'error');
            document.getElementById('registerPassword')?.classList.add('input-error');
            document.getElementById('confirmPassword')?.classList.add('input-error');
            this.applyShake('registerForm');
            return;
        }

        if (formData.password.length < 6) {
            this.showNotification('Password must be at least 6 characters', 'error');
            document.getElementById('registerPassword')?.classList.add('input-error');
            this.applyShake('registerForm');
            return;
        }

        if (this.users[formData.email]) {
            this.showNotification('Email already exists', 'error');
            document.getElementById('registerEmail')?.classList.add('input-error');
            this.applyShake('registerForm');
            return;
        }

        this.register(formData);
        document.getElementById('registerFormElement').reset();
    }

    toggleUserMenu() {
        const dropdown = document.getElementById('userDropdown');
        dropdown.classList.toggle('active');
    }

    // Profile Management
    openProfileModal() {
        if (this.currentUser) {
            document.getElementById('editFirstName').value = this.currentUser.firstName;
            document.getElementById('editLastName').value = this.currentUser.lastName;
            document.getElementById('editStudentId').value = this.currentUser.studentId || '';
            document.getElementById('editYear').value = this.currentUser.year || '';
            document.getElementById('editDepartment').value = this.currentUser.department || '';
            document.getElementById('editCollege').value = this.currentUser.college || '';
            
            document.getElementById('profileModal').classList.add('active');
        }
    }

    saveProfile() {
        if (this.currentUser) {
            this.currentUser.firstName = document.getElementById('editFirstName').value;
            this.currentUser.lastName = document.getElementById('editLastName').value;
            this.currentUser.studentId = document.getElementById('editStudentId').value;
            this.currentUser.year = document.getElementById('editYear').value;
            this.currentUser.department = document.getElementById('editDepartment').value;
            this.currentUser.college = document.getElementById('editCollege').value;
            
            this.saveUserData();
            this.updateUserDisplay();
            this.loadProfile();
            this.addActivity('profile_updated', 'Profile information updated');
            this.closeModal('profileModal');
            this.showNotification('Profile updated successfully!', 'success');
        }
    }

    loadProfile() {
        if (this.currentUser) {
            document.getElementById('profileFullName').textContent = 
                `${this.currentUser.firstName} ${this.currentUser.lastName}`;
            document.getElementById('profileEmail').textContent = this.currentUser.email;
            document.getElementById('profileStudentId').textContent = this.currentUser.studentId || '-';
            document.getElementById('profileDepartment').textContent = this.currentUser.department || '-';
            document.getElementById('profileYear').textContent = this.currentUser.year || '-';
            document.getElementById('profileCollege').textContent = this.currentUser.college || '-';
            
            // Update statistics
            document.getElementById('profileTotalTasks').textContent = this.tasks.length;
            document.getElementById('profileCompletedTasks').textContent = 
                this.tasks.filter(t => t.status === 'completed').length;
            document.getElementById('profileActiveGoals').textContent = this.goals.length;
            document.getElementById('profileStudyStreak').textContent = this.settings.studyStreak;
            
            this.loadRecentActivity();
            this.loadAchievements();
        }
    }

    loadRecentActivity() {
        const container = document.getElementById('recentActivity');
        const recentActivities = this.activities.slice(0, 10);
        
        if (recentActivities.length === 0) {
            container.innerHTML = '<p class="no-activity">No recent activity</p>';
            return;
        }
        
        container.innerHTML = recentActivities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">
                    <i class="fas ${this.getActivityIcon(activity.type)}"></i>
                </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.description}</div>
                    <div class="activity-time">${this.formatDate(activity.timestamp)}</div>
                </div>
            </div>
        `).join('');
    }

    getActivityIcon(type) {
        const icons = {
            'task_created': 'fa-plus',
            'task_completed': 'fa-check',
            'goal_created': 'fa-target',
            'goal_completed': 'fa-trophy',
            'login': 'fa-sign-in-alt',
            'logout': 'fa-sign-out-alt',
            'profile_updated': 'fa-user-edit',
            'account_created': 'fa-user-plus'
        };
        return icons[type] || 'fa-info';
    }

    loadAchievements() {
        const container = document.getElementById('achievementsList');
        const achievements = this.calculateAchievements();
        
        container.innerHTML = achievements.map(achievement => `
            <div class="achievement-item ${achievement.unlocked ? 'unlocked' : 'locked'}">
                <div class="achievement-icon">
                    <i class="fas ${achievement.icon}"></i>
                </div>
                <div class="achievement-title">${achievement.title}</div>
                <div class="achievement-desc">${achievement.description}</div>
            </div>
        `).join('');
    }

    calculateAchievements() {
        const completedTasks = this.tasks.filter(t => t.status === 'completed').length;
        const studyStreak = this.settings.studyStreak;
        
        return [
            {
                title: 'First Steps',
                description: 'Complete your first task',
                icon: 'fa-baby',
                unlocked: completedTasks >= 1
            },
            {
                title: 'Task Master',
                description: 'Complete 10 tasks',
                icon: 'fa-medal',
                unlocked: completedTasks >= 10
            },
            {
                title: 'Dedicated Student',
                description: '7-day study streak',
                icon: 'fa-fire',
                unlocked: studyStreak >= 7
            },
            {
                title: 'Goal Setter',
                description: 'Create your first goal',
                icon: 'fa-bullseye',
                unlocked: this.goals.length >= 1
            }
        ];
    }

    saveToStorage() {
        this.saveUserData();
    }

    formatDate(date) {
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    formatDateForInput(date) {
        const d = new Date(date);
        return d.toISOString().slice(0, 16);
    }

    isToday(date) {
        const today = new Date();
        return date.toDateString() === today.toDateString();
    }
}

// Initialize the application
let planner;
document.addEventListener('DOMContentLoaded', () => {
    planner = new StudyPlanner();
});

// Service Worker for offline functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered'))
            .catch(error => console.log('SW registration failed'));
    });
}

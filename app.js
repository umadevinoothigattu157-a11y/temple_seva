// Data Models
const dataModels = {
    Users: { id: '', username: '', password: '', role: '', templeId: '', displayName: '', avatarColor: '' },
    Temples: { id: '', name: '', description: '', location: '', ownerUserId: '', fund_needed: 0, fund_received: 0, images: [], createdAt: '' },
    Transactions: { id: '', donorId: '', templeId: '', amount: 0, timestamp: '', message: '', paymentMethod: '' }
};

// API Service (Mock for localStorage, ready for REST API)
const apiService = {
    // Users API
    users: {
        getAll: () => JSON.parse(localStorage.getItem('users') || '[]'),
        getById: (id) => apiService.users.getAll().find(user => user.id === id),
        getByUsername: (username) => apiService.users.getAll().find(user => user.username === username),
        create: (user) => {
            const users = apiService.users.getAll();
            user.id = 'user_' + Date.now();
            user.avatarColor = getRandomColor();
            users.push(user);
            localStorage.setItem('users', JSON.stringify(users));
            return user;
        },
        update: (id, updates) => {
            const users = apiService.users.getAll();
            const index = users.findIndex(user => user.id === id);
            if (index !== -1) {
                users[index] = { ...users[index], ...updates };
                localStorage.setItem('users', JSON.stringify(users));
                return users[index];
            }
            return null;
        },
        delete: (id) => {
            const users = apiService.users.getAll().filter(user => user.id !== id);
            localStorage.setItem('users', JSON.stringify(users));
        }
    },

    // Temples API
    temples: {
        getAll: () => JSON.parse(localStorage.getItem('temples') || '[]'),
        getById: (id) => apiService.temples.getAll().find(temple => temple.id === id),
        getByOwner: (userId) => apiService.temples.getAll().filter(temple => temple.ownerUserId === userId),
        getFeatured: () => {
            const temples = apiService.temples.getAll();
            return temples
                .filter(temple => temple.fund_needed > 0)
                .sort((a, b) => b.fund_needed - a.fund_needed)
                .slice(0, 3);
        },
        create: (temple) => {
            const temples = apiService.temples.getAll();
            temple.id = 'temple_' + Date.now();
            temple.createdAt = new Date().toISOString();
            temples.push(temple);
            localStorage.setItem('temples', JSON.stringify(temples));
            return temple;
        },
        update: (id, updates) => {
            const temples = apiService.temples.getAll();
            const index = temples.findIndex(temple => temple.id === id);
            if (index !== -1) {
                temples[index] = { ...temples[index], ...updates };
                localStorage.setItem('temples', JSON.stringify(temples));
                return temples[index];
            }
            return null;
        },
        delete: (id) => {
            const temples = apiService.temples.getAll().filter(temple => temple.id !== id);
            localStorage.setItem('temples', JSON.stringify(temples));
        }
    },

    // Transactions API
    transactions: {
        getAll: () => JSON.parse(localStorage.getItem('transactions') || '[]'),
        getById: (id) => apiService.transactions.getAll().find(transaction => transaction.id === id),
        getByDonor: (donorId) => apiService.transactions.getAll().filter(transaction => transaction.donorId === donorId),
        getByTemple: (templeId) => apiService.transactions.getAll().filter(transaction => transaction.templeId === templeId),
        create: (transaction) => {
            const transactions = apiService.transactions.getAll();
            transaction.id = 'tx_' + Date.now();
            transaction.timestamp = new Date().toISOString();
            transactions.push(transaction);
            localStorage.setItem('transactions', JSON.stringify(transactions));
            return transaction;
        }
    }
};

// Utility Functions
function getRandomColor() {
    const colors = ['#4a6fa5', '#6b8cbc', '#ff9a3d', '#28a745', '#dc3545', '#6f42c1', '#e83e8c', '#20c997'];
    return colors[Math.floor(Math.random() * colors.length)];
}

function formatCurrency(amount) {
    return '₹' + amount.toLocaleString('en-IN');
}

// Auth Service
const authService = {
    currentUser: null,

    init: () => {
        const userData = sessionStorage.getItem('currentUser');
        if (userData) {
            authService.currentUser = JSON.parse(userData);
            authService.updateUI();
            uiService.renderHomePage();
        }
    },

    login: (username, password) => {
        const user = apiService.users.getByUsername(username);
        if (user && user.password === password) {
            authService.currentUser = user;
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            authService.updateUI();
            uiService.renderHomePage();
            return true;
        }
        return false;
    },

    logout: () => {
        authService.currentUser = null;
        sessionStorage.removeItem('currentUser');
        authService.updateUI();
        uiService.renderHomePage();
        uiService.showPage('home');
    },

    signup: (userData) => {
        const existingUser = apiService.users.getByUsername(userData.username);
        if (existingUser) {
            return { success: false, message: 'Username already exists' };
        }

        const newUser = apiService.users.create(userData);
        
        // If temple member, create temple
        if (userData.role === 'temple_member') {
            const temple = apiService.temples.create({
                name: userData.templeName,
                description: userData.templeDescription,
                location: userData.templeLocation,
                ownerUserId: newUser.id,
                fund_needed: parseFloat(userData.fundNeeded) || 0,
                fund_received: 0,
                images: userData.templeImages ? userData.templeImages.split('\n').filter(url => url.trim() !== '') : []
            });
            
            // Update user with templeId
            apiService.users.update(newUser.id, { templeId: temple.id });
            newUser.templeId = temple.id;
        }

        authService.currentUser = newUser;
        sessionStorage.setItem('currentUser', JSON.stringify(newUser));
        authService.updateUI();
        uiService.renderHomePage();
        
        return { success: true };
    },

    updateUI: () => {
        const authButtons = document.getElementById('auth-buttons');
        const userInfo = document.getElementById('user-info');
        const usernameDisplay = document.getElementById('username-display');
        const userRole = document.getElementById('user-role');
        const userAvatar = document.getElementById('user-avatar');
        const templesLink = document.getElementById('temples-link');
        const transactionsLink = document.getElementById('transactions-link');
        const dashboardLink = document.getElementById('dashboard-link');
        const templeMemberActions = document.getElementById('temple-member-actions');
        const fab = document.getElementById('fab');

        if (authService.currentUser) {
            authButtons.style.display = 'none';
            userInfo.style.display = 'flex';
            usernameDisplay.textContent = authService.currentUser.displayName || authService.currentUser.username;
            userRole.textContent = authService.currentUser.role === 'temple_member' ? 'Temple Member' : 'Donor';
            
            // Set avatar color
            if (authService.currentUser.avatarColor) {
                userAvatar.style.background = authService.currentUser.avatarColor;
            }

            // Show/hide navigation based on role
            if (authService.currentUser.role === 'temple_member') {
                templesLink.style.display = 'flex';
                transactionsLink.style.display = 'flex';
                dashboardLink.style.display = 'flex';
                templeMemberActions.style.display = 'block';
                fab.style.display = 'flex';
            } else if (authService.currentUser.role === 'donor') {
                templesLink.style.display = 'flex';
                transactionsLink.style.display = 'flex';
                dashboardLink.style.display = 'flex';
                templeMemberActions.style.display = 'none';
                fab.style.display = 'none';
            }
        } else {
            authButtons.style.display = 'flex';
            userInfo.style.display = 'none';
            templesLink.style.display = 'none';
            transactionsLink.style.display = 'none';
            dashboardLink.style.display = 'none';
            templeMemberActions.style.display = 'none';
            fab.style.display = 'none';
        }
    },

    isAuthenticated: () => !!authService.currentUser,

    hasRole: (role) => authService.currentUser && authService.currentUser.role === role,

    canEditTemple: (templeId) => {
        if (!authService.currentUser) return false;
        if (authService.currentUser.role === 'temple_member') {
            const temple = apiService.temples.getById(templeId);
            return temple && temple.ownerUserId === authService.currentUser.id;
        }
        return false;
    }
};

// UI Service
const uiService = {
    init: () => {
        // Navigation
        document.querySelectorAll('[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.target.getAttribute('data-page');
                uiService.showPage(page);
            });
        });

        // Home button
        document.getElementById('home-btn').addEventListener('click', (e) => {
            e.preventDefault();
            uiService.showPage('home');
        });

        // Auth buttons
        document.getElementById('login-btn').addEventListener('click', () => {
            uiService.showModal('login-modal');
        });

        document.getElementById('signup-btn').addEventListener('click', () => {
            uiService.showModal('signup-modal');
        });

        document.getElementById('logout-btn').addEventListener('click', () => {
            authService.logout();
        });

        document.getElementById('explore-temples-btn').addEventListener('click', () => {
            uiService.showPage('temples');
        });

        // Floating Action Button
        document.getElementById('fab').addEventListener('click', () => {
            uiService.showTempleModal();
        });

        // Forms
        document.getElementById('login-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('login-username').value;
            const password = document.getElementById('login-password').value;
            
            if (authService.login(username, password)) {
                uiService.hideModal('login-modal');
                uiService.showToast('Login successful!', 'success');
                uiService.showPage('home');
            } else {
                uiService.showToast('Invalid username or password', 'error');
            }
        });

        document.getElementById('signup-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const role = document.getElementById('signup-role').value;
            const username = document.getElementById('signup-username').value;
            const password = document.getElementById('signup-password').value;
            const displayName = document.getElementById('display-name').value;
            
            let userData = {
                username,
                password,
                role,
                displayName: displayName || username
            };

            if (role === 'temple_member') {
                userData.templeName = document.getElementById('temple-name').value;
                userData.templeDescription = document.getElementById('temple-description').value;
                userData.templeLocation = document.getElementById('temple-location').value;
                userData.fundNeeded = document.getElementById('fund-needed').value;
                userData.templeImages = document.getElementById('temple-images').value;
            }

            const result = authService.signup(userData);
            if (result.success) {
                uiService.hideModal('signup-modal');
                uiService.showToast('Account created successfully!', 'success');
                uiService.showPage('home');
            } else {
                uiService.showToast(result.message, 'error');
            }
        });

        document.getElementById('signup-role').addEventListener('change', (e) => {
            const role = e.target.value;
            document.getElementById('temple-name-group').style.display = role === 'temple_member' ? 'block' : 'none';
            document.getElementById('temple-description-group').style.display = role === 'temple_member' ? 'block' : 'none';
            document.getElementById('temple-location-group').style.display = role === 'temple_member' ? 'block' : 'none';
            document.getElementById('fund-needed-group').style.display = role === 'temple_member' ? 'block' : 'none';
            document.getElementById('temple-images-group').style.display = role === 'temple_member' ? 'block' : 'none';
            document.getElementById('display-name-group').style.display = role === 'donor' ? 'block' : 'none';
        });

        // Switch between login and signup
        document.getElementById('switch-to-signup').addEventListener('click', (e) => {
            e.preventDefault();
            uiService.hideModal('login-modal');
            uiService.showModal('signup-modal');
        });

        document.getElementById('switch-to-login').addEventListener('click', (e) => {
            e.preventDefault();
            uiService.hideModal('signup-modal');
            uiService.showModal('login-modal');
        });

        // Temple actions
        document.getElementById('add-temple-btn').addEventListener('click', () => {
            uiService.showTempleModal();
        });

        document.getElementById('temple-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('temple-id').value;
            const name = document.getElementById('temple-modal-name').value;
            const description = document.getElementById('temple-modal-description').value;
            const location = document.getElementById('temple-modal-location').value;
            const fund_needed = parseFloat(document.getElementById('temple-modal-fund-needed').value);
            const images = document.getElementById('temple-modal-images').value.split('\n').filter(url => url.trim() !== '');

            if (id) {
                // Update existing temple
                apiService.temples.update(id, { name, description, location, fund_needed, images });
                uiService.showToast('Temple updated successfully!', 'success');
            } else {
                // Create new temple
                apiService.temples.create({
                    name,
                    description,
                    location,
                    ownerUserId: authService.currentUser.id,
                    fund_needed,
                    fund_received: 0,
                    images
                });
                uiService.showToast('Temple created successfully!', 'success');
            }

            uiService.hideModal('temple-modal');
            uiService.renderTemples();
            uiService.renderHomePage();
        });

        // Donate form
        document.getElementById('donate-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const templeId = document.getElementById('donate-temple-id').value;
            const amount = parseFloat(document.getElementById('donate-amount').value);
            const message = document.getElementById('donate-message').value;
            const paymentMethod = document.getElementById('payment-method').value;

            const temple = apiService.temples.getById(templeId);
            if (!temple) {
                uiService.showToast('Temple not found', 'error');
                return;
            }

            if (amount <= 0) {
                uiService.showToast('Amount must be positive', 'error');
                return;
            }

            if (amount > temple.fund_needed) {
                uiService.showToast(`Amount exceeds remaining need of ${formatCurrency(temple.fund_needed)}`, 'error');
                return;
            }

            // Create transaction
            apiService.transactions.create({
                donorId: authService.currentUser.id,
                templeId,
                amount,
                message,
                paymentMethod
            });

            // Update temple funding - FIXED: Properly update without duplication
            const updatedFundReceived = temple.fund_received + amount;
            const updatedFundNeeded = Math.max(0, temple.fund_needed - amount);
            
            apiService.temples.update(templeId, {
                fund_received: updatedFundReceived,
                fund_needed: updatedFundNeeded
            });

            uiService.hideModal('donate-modal');
            uiService.showToast(`Thank you for your donation of ${formatCurrency(amount)}!`, 'success');
            
            // Refresh all temple displays
            uiService.renderTemples();
            uiService.renderHomePage();
            uiService.renderFeaturedTemples();
        });

        // Payment method selection
        document.querySelectorAll('.payment-method').forEach(method => {
            method.addEventListener('click', () => {
                document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
                method.classList.add('active');
                document.getElementById('payment-method').value = method.getAttribute('data-method');
            });
        });

        // Search and filter
        document.getElementById('search-temples').addEventListener('input', uiService.renderTemples);
        document.getElementById('filter-location').addEventListener('change', uiService.renderTemples);
        document.getElementById('filter-sort').addEventListener('change', uiService.renderTemples);

        // Close modals
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                uiService.hideModal(modal.id);
            });
        });

        // Close modals when clicking outside
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    uiService.hideModal(modal.id);
                }
            });
        });

        // Initialize data if empty
        if (apiService.users.getAll().length === 0) {
            uiService.initializeSampleData();
        }

        // Initialize auth
        authService.init();
        
        // Load featured temples on home page
        uiService.renderFeaturedTemples();
    },

    initializeSampleData: () => {
        // Create sample data with images
        const sampleTempleMember = apiService.users.create({
            username: 'ganesh_temple',
            password: 'password',
            role: 'temple_member',
            displayName: 'Ganesh Temple Admin'
        });

        const sampleTemple = apiService.temples.create({
            name: 'Ganesh Temple',
            description: 'A beautiful temple dedicated to Lord Ganesh, located in the heart of the city. We are raising funds for temple renovation and community programs.',
            location: 'Mumbai, Maharashtra',
            ownerUserId: sampleTempleMember.id,
            fund_needed: 50000,
            fund_received: 15000,
            images: [
                'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=400',
                'https://images.unsplash.com/photo-1548013146-72479768bada?w=400'
            ]
        });

        apiService.users.update(sampleTempleMember.id, { templeId: sampleTemple.id });

        const sampleTemple2 = apiService.temples.create({
            name: 'Shiva Temple',
            description: 'Ancient Shiva temple needing restoration work. Help us preserve this historical site for future generations.',
            location: 'Varanasi, Uttar Pradesh',
            ownerUserId: 'user_' + (Date.now() + 1),
            fund_needed: 75000,
            fund_received: 25000,
            images: [
                'https://images.unsplash.com/photo-1601132359864-bcb26b4d0d6c?w=400',
                'https://images.unsplash.com/photo-1594736797933-d0d69bc6bd3a?w=400'
            ]
        });

        const sampleTemple3 = apiService.temples.create({
            name: 'Krishna Temple',
            description: 'A peaceful temple dedicated to Lord Krishna. We need funds for daily rituals and community kitchen.',
            location: 'Mathura, Uttar Pradesh',
            ownerUserId: 'user_' + (Date.now() + 2),
            fund_needed: 30000,
            fund_received: 5000,
            images: [
                'https://images.unsplash.com/photo-1547999475-0c6d4f825d4a?w=400',
                'https://images.unsplash.com/photo-1594736797933-d0d69bc6bd3a?w=400'
            ]
        });

        const sampleDonor = apiService.users.create({
            username: 'donor1',
            password: 'password',
            role: 'donor',
            displayName: 'Generous Donor'
        });

        apiService.transactions.create({
            donorId: sampleDonor.id,
            templeId: sampleTemple.id,
            amount: 15000,
            message: 'Happy to support this wonderful temple',
            paymentMethod: 'upi'
        });

        apiService.transactions.create({
            donorId: sampleDonor.id,
            templeId: sampleTemple2.id,
            amount: 10000,
            message: 'For temple restoration',
            paymentMethod: 'card'
        });
    },

    renderHomePage: () => {
        const welcomeMessage = document.getElementById('welcome-message');
        const recentTransactions = document.getElementById('recent-transactions');
        const guestContent = document.getElementById('guest-content');

        if (authService.isAuthenticated()) {
            guestContent.style.display = 'none';
            welcomeMessage.style.display = 'block';
            recentTransactions.style.display = 'block';

            if (authService.hasRole('donor')) {
                // Donor welcome message
                welcomeMessage.innerHTML = `
                    <div class="welcome-message">
                        <h2><i class="fas fa-hands-helping"></i> Welcome, ${authService.currentUser.displayName || authService.currentUser.username}!</h2>
                        <p>Thank you for supporting our temples. Your generosity helps preserve our cultural heritage and support community initiatives.</p>
                        <div style="margin-top: 1.5rem;">
                            <button class="btn btn-accent pulse" onclick="uiService.showPage('temples')">
                                <i class="fas fa-temple"></i> Connect & Support Temples
                            </button>
                        </div>
                    </div>
                `;

                // Recent transactions for donor
                const transactions = apiService.transactions.getByDonor(authService.currentUser.id)
                    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                    .slice(0, 5);

                if (transactions.length > 0) {
                    let html = `
                        <div class="enhanced-card">
                            <h2 class="page-title"><i class="fas fa-history"></i> Your Recent Donations</h2>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Amount</th>
                                        <th>Temple</th>
                                        <th>Message</th>
                                    </tr>
                                </thead>
                                <tbody>
                    `;
                    
                    transactions.forEach(transaction => {
                        const date = new Date(transaction.timestamp).toLocaleDateString();
                        const temple = apiService.temples.getById(transaction.templeId);
                        
                        html += `
                            <tr>
                                <td>${date}</td>
                                <td><strong>${formatCurrency(transaction.amount)}</strong></td>
                                <td>${temple ? temple.name : 'Unknown Temple'}</td>
                                <td>${transaction.message || '-'}</td>
                            </tr>
                        `;
                    });
                    
                    html += `
                                </tbody>
                            </table>
                            <div style="text-align: center; margin-top: 1rem;">
                                <button class="btn btn-outline" onclick="uiService.showPage('transactions')">
                                    <i class="fas fa-list"></i> View All Transactions
                                </button>
                            </div>
                        </div>
                    `;
                    recentTransactions.innerHTML = html;
                } else {
                    recentTransactions.innerHTML = `
                        <div class="enhanced-card">
                            <h2 class="page-title"><i class="fas fa-history"></i> Your Recent Donations</h2>
                            <div class="empty-state">
                                <i class="fas fa-donate"></i>
                                <h3>No Donations Yet</h3>
                                <p>Start supporting temples by making your first donation!</p>
                                <button class="btn btn-accent pulse" style="margin-top: 1rem;" onclick="uiService.showPage('temples')">
                                    <i class="fas fa-temple"></i> Browse Temples
                                </button>
                            </div>
                        </div>
                    `;
                }
            } else if (authService.hasRole('temple_member')) {
                // Temple member welcome message
                const temple = apiService.temples.getByOwner(authService.currentUser.id)[0];
                if (temple) {
                    const progress = (temple.fund_received / (temple.fund_received + temple.fund_needed)) * 100;
                    const isFullyFunded = temple.fund_needed <= 0;

                    welcomeMessage.innerHTML = `
                        <div class="welcome-message">
                            <h2><i class="fas fa-temple"></i> Hi, ${authService.currentUser.displayName || authService.currentUser.username}!</h2>
                            <p>Welcome to your temple management dashboard. Here's an overview of your temple's status.</p>
                            <div class="enhanced-card" style="margin-top: 1.5rem;">
                                <h3>${temple.name}</h3>
                                <p><i class="fas fa-map-marker-alt"></i> ${temple.location}</p>
                                <p>${temple.description}</p>
                                <div class="progress-container">
                                    <div class="enhanced-progress">
                                        <div class="enhanced-progress-fill" style="width: ${progress}%"></div>
                                    </div>
                                    <div class="progress-text">
                                        <span>${formatCurrency(temple.fund_received)} raised</span>
                                        <span>${formatCurrency(temple.fund_needed)} needed</span>
                                    </div>
                                </div>
                                <div class="fund-stats">
                                    <div class="stat">
                                        <div class="stat-value">${Math.round(progress)}%</div>
                                        <div class="stat-label">Funded</div>
                                    </div>
                                    <div class="stat">
                                        <div class="stat-value">${formatCurrency(temple.fund_received)}</div>
                                        <div class="stat-label">Received</div>
                                    </div>
                                    <div class="stat">
                                        <div class="stat-value">${formatCurrency(temple.fund_needed)}</div>
                                        <div class="stat-label">To Go</div>
                                    </div>
                                </div>
                                ${isFullyFunded ? 
                                    '<div class="badge badge-success" style="margin-top: 1rem;">Fully Funded!</div>' : 
                                    '<button class="btn btn-primary" style="margin-top: 1rem;" onclick="uiService.showTempleModal(\'' + temple.id + '\')"><i class="fas fa-edit"></i> Update Temple</button>'}
                            </div>
                        </div>
                    `;

                    // Recent transactions for temple member
                    const transactions = apiService.transactions.getByTemple(temple.id)
                        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                        .slice(0, 5);

                    if (transactions.length > 0) {
                        let html = `
                            <div class="enhanced-card">
                                <h2 class="page-title"><i class="fas fa-history"></i> Recent Donations to Your Temple</h2>
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Amount</th>
                                            <th>Donor</th>
                                            <th>Message</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                        `;
                        
                        transactions.forEach(transaction => {
                            const date = new Date(transaction.timestamp).toLocaleDateString();
                            const donor = apiService.users.getById(transaction.donorId);
                            
                            html += `
                                <tr>
                                    <td>${date}</td>
                                    <td><strong>${formatCurrency(transaction.amount)}</strong></td>
                                    <td>${donor ? (donor.displayName || donor.username) : 'Anonymous'}</td>
                                    <td>${transaction.message || '-'}</td>
                                </tr>
                            `;
                        });
                        
                        html += `
                                    </tbody>
                                </table>
                                <div style="text-align: center; margin-top: 1rem;">
                                    <button class="btn btn-outline" onclick="uiService.showPage('transactions')">
                                        <i class="fas fa-list"></i> View All Transactions
                                    </button>
                                </div>
                            </div>
                        `;
                        recentTransactions.innerHTML = html;
                    } else {
                        recentTransactions.innerHTML = `
                            <div class="enhanced-card">
                                <h2 class="page-title"><i class="fas fa-history"></i> Recent Donations to Your Temple</h2>
                                <div class="empty-state">
                                    <i class="fas fa-donate"></i>
                                    <h3>No Donations Yet</h3>
                                    <p>Your temple hasn't received any donations yet.</p>
                                </div>
                            </div>
                        `;
                    }
                } else {
                    welcomeMessage.innerHTML = `
                        <div class="welcome-message">
                            <h2><i class="fas fa-temple"></i> Hi, ${authService.currentUser.displayName || authService.currentUser.username}!</h2>
                            <p>Welcome to TempleSeva! You haven't added a temple yet.</p>
                            <div style="margin-top: 1.5rem;">
                                <button class="btn btn-primary pulse" onclick="uiService.showTempleModal()">
                                    <i class="fas fa-plus"></i> Add Your Temple
                                </button>
                            </div>
                        </div>
                    `;
                    recentTransactions.innerHTML = '';
                }
            }
        } else {
            welcomeMessage.style.display = 'none';
            recentTransactions.style.display = 'none';
            guestContent.style.display = 'block';
        }
    },

    showPage: (pageId) => {
        // Update active nav link
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-page="${pageId}"]`).classList.add('active');

        // Hide all pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });

        // Show selected page
        document.getElementById(pageId).classList.add('active');

        // Load page-specific content
        switch (pageId) {
            case 'temples':
                uiService.renderTemples();
                break;
            case 'transactions':
                uiService.renderTransactions();
                break;
            case 'dashboard':
                uiService.renderDashboard();
                break;
            case 'home':
                uiService.renderHomePage();
                uiService.renderFeaturedTemples();
                break;
        }
    },

    showModal: (modalId) => {
        document.getElementById(modalId).classList.add('active');
    },

    hideModal: (modalId) => {
        document.getElementById(modalId).classList.remove('active');
        
        // Reset forms
        if (modalId === 'login-modal') {
            document.getElementById('login-form').reset();
        } else if (modalId === 'signup-modal') {
            document.getElementById('signup-form').reset();
            document.getElementById('temple-name-group').style.display = 'none';
            document.getElementById('temple-description-group').style.display = 'none';
            document.getElementById('temple-location-group').style.display = 'none';
            document.getElementById('fund-needed-group').style.display = 'none';
            document.getElementById('temple-images-group').style.display = 'none';
            document.getElementById('display-name-group').style.display = 'none';
        } else if (modalId === 'donate-modal') {
            document.getElementById('donate-form').reset();
            document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
            document.querySelector('.payment-method[data-method="card"]').classList.add('active');
            document.getElementById('payment-method').value = 'card';
        } else if (modalId === 'temple-modal') {
            document.getElementById('temple-form').reset();
            document.getElementById('temple-id').value = '';
            document.getElementById('temple-modal-title').innerHTML = '<i class="fas fa-temple"></i> Add Temple';
        }
    },

    showToast: (message, type = 'success') => {
        const toast = document.getElementById('toast');
        const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
        toast.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
        toast.className = 'toast';
        toast.classList.add(type);
        toast.classList.add('active');

        setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    },

    renderFeaturedTemples: () => {
        const featuredTemplesContainer = document.getElementById('featured-temples');
        const featuredTemples = apiService.temples.getFeatured();

        if (featuredTemples.length === 0) {
            featuredTemplesContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-temple"></i>
                    <h3>No Featured Temples</h3>
                    <p>Check back later for temples needing support.</p>
                </div>
            `;
            return;
        }

        featuredTemplesContainer.innerHTML = featuredTemples.map(temple => {
            const progress = (temple.fund_received / (temple.fund_received + temple.fund_needed)) * 100;
            const isFullyFunded = temple.fund_needed <= 0;

            return `
                <div class="enhanced-card temple-card">
                    <div class="temple-image ${temple.images && temple.images.length > 0 ? 'has-image' : ''}" 
                         style="${temple.images && temple.images.length > 0 ? `background-image: url('${temple.images[0]}')` : ''}">
                        <i class="fas fa-temple"></i>
                    </div>
                    <div class="temple-header">
                        <h3 class="temple-name">${temple.name}</h3>
                        ${isFullyFunded ? '<span class="badge badge-success">Fully Funded</span>' : 
                          '<span class="badge badge-warning">Needs Support</span>'}
                    </div>
                    <p><i class="fas fa-map-marker-alt"></i> ${temple.location}</p>
                    <p>${temple.description.substring(0, 100)}...</p>
                    <div class="progress-container">
                        <div class="enhanced-progress">
                            <div class="enhanced-progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-text">
                            <span>${formatCurrency(temple.fund_received)} raised</span>
                            <span>${formatCurrency(temple.fund_needed)} needed</span>
                        </div>
                    </div>
                    <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                        ${!isFullyFunded ? 
                            `<button class="btn btn-accent donate-btn" data-temple-id="${temple.id}">
                                <i class="fas fa-donate"></i> Donate
                            </button>` : ''}
                        <button class="btn btn-outline view-temple-btn" data-temple-id="${temple.id}">
                            <i class="fas fa-info-circle"></i> Details
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Add event listeners
        document.querySelectorAll('.donate-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!authService.isAuthenticated()) {
                    uiService.showModal('login-modal');
                    return;
                }
                const templeId = e.target.closest('.donate-btn').getAttribute('data-temple-id');
                uiService.showDonateModal(templeId);
            });
        });

        document.querySelectorAll('.view-temple-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                uiService.showPage('temples');
            });
        });
    },

    renderTemples: () => {
        const templesList = document.getElementById('temples-list');
        let temples = apiService.temples.getAll();

        // Apply search filter
        const searchTerm = document.getElementById('search-temples').value.toLowerCase();
        if (searchTerm) {
            temples = temples.filter(temple => 
                temple.name.toLowerCase().includes(searchTerm) || 
                temple.description.toLowerCase().includes(searchTerm) ||
                temple.location.toLowerCase().includes(searchTerm)
            );
        }

        // Apply location filter
        const locationFilter = document.getElementById('filter-location').value;
        if (locationFilter) {
            temples = temples.filter(temple => temple.location.includes(locationFilter));
        }

        // Apply sorting
        const sortBy = document.getElementById('filter-sort').value;
        if (sortBy === 'needed') {
            temples.sort((a, b) => b.fund_needed - a.fund_needed);
        } else if (sortBy === 'recent') {
            temples.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        } else if (sortBy === 'name') {
            temples.sort((a, b) => a.name.localeCompare(b.name));
        }

        // For donors, only show temples with remaining need
        if (authService.currentUser && authService.currentUser.role === 'donor') {
            temples = temples.filter(temple => temple.fund_needed > 0);
        }

        // For temple members, only show their temple
        if (authService.currentUser && authService.currentUser.role === 'temple_member') {
            temples = temples.filter(temple => temple.ownerUserId === authService.currentUser.id);
        }

        if (temples.length === 0) {
            templesList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-temple"></i>
                    <h3>No Temples Found</h3>
                    <p>${authService.currentUser ? 'No temples match your current filters.' : 'Log in to see temples needing support.'}</p>
                </div>
            `;
            return;
        }

        templesList.innerHTML = temples.map(temple => {
            const progress = (temple.fund_received / (temple.fund_received + temple.fund_needed)) * 100;
            const isFullyFunded = temple.fund_needed <= 0;
            const canEdit = authService.canEditTemple(temple.id);

            return `
                <div class="enhanced-card temple-card">
                    <div class="temple-image ${temple.images && temple.images.length > 0 ? 'has-image' : ''}" 
                         style="${temple.images && temple.images.length > 0 ? `background-image: url('${temple.images[0]}')` : ''}">
                        <i class="fas fa-temple"></i>
                    </div>
                    
                    ${temple.images && temple.images.length > 1 ? `
                        <div class="image-gallery">
                            ${temple.images.slice(1, 4).map(img => `
                                <img src="${img}" alt="${temple.name}" class="gallery-image" 
                                     onclick="this.style.transform='scale(2)'; setTimeout(() => this.style.transform='scale(1)', 2000)">
                            `).join('')}
                            ${temple.images.length > 4 ? `<div class="gallery-image" style="background: var(--gradient); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">+${temple.images.length - 3}</div>` : ''}
                        </div>
                    ` : ''}
                    
                    <div class="temple-header">
                        <h3 class="temple-name">${temple.name}</h3>
                        ${isFullyFunded ? '<span class="badge badge-success">Fully Funded</span>' : 
                          '<span class="badge badge-warning">Needs Support</span>'}
                    </div>
                    <p><i class="fas fa-map-marker-alt"></i> ${temple.location}</p>
                    <p>${temple.description}</p>
                    <div class="progress-container">
                        <div class="enhanced-progress">
                            <div class="enhanced-progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-text">
                            <span>${formatCurrency(temple.fund_received)} raised</span>
                            <span>${formatCurrency(temple.fund_needed)} needed</span>
                        </div>
                    </div>
                    <div class="fund-stats">
                        <div class="stat">
                            <div class="stat-value">${Math.round(progress)}%</div>
                            <div class="stat-label">Funded</div>
                        </div>
                        <div class="stat">
                            <div class="stat-value">${formatCurrency(temple.fund_received)}</div>
                            <div class="stat-label">Received</div>
                        </div>
                        <div class="stat">
                            <div class="stat-value">${formatCurrency(temple.fund_needed)}</div>
                            <div class="stat-label">To Go</div>
                        </div>
                    </div>
                    <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                        ${authService.hasRole('donor') && !isFullyFunded ? 
                            `<button class="btn btn-accent donate-btn" data-temple-id="${temple.id}">
                                <i class="fas fa-donate"></i> Donate
                            </button>` : ''}
                        ${canEdit ? 
                            `<button class="btn btn-primary edit-temple-btn" data-temple-id="${temple.id}">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                             <button class="btn btn-danger delete-temple-btn" data-temple-id="${temple.id}">
                                <i class="fas fa-trash"></i> Delete
                             </button>` : ''}
                    </div>
                </div>
            `;
        }).join('');

        // Add event listeners
        document.querySelectorAll('.donate-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const templeId = e.target.closest('.donate-btn').getAttribute('data-temple-id');
                uiService.showDonateModal(templeId);
            });
        });

        document.querySelectorAll('.edit-temple-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const templeId = e.target.closest('.edit-temple-btn').getAttribute('data-temple-id');
                uiService.showTempleModal(templeId);
            });
        });

        document.querySelectorAll('.delete-temple-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const templeId = e.target.closest('.delete-temple-btn').getAttribute('data-temple-id');
                if (confirm('Are you sure you want to delete this temple? This action cannot be undone.')) {
                    apiService.temples.delete(templeId);
                    uiService.showToast('Temple deleted successfully', 'success');
                    uiService.renderTemples();
                    uiService.renderHomePage();
                }
            });
        });
    },

    showDonateModal: (templeId) => {
        if (!authService.isAuthenticated()) {
            uiService.showModal('login-modal');
            return;
        }

        const temple = apiService.temples.getById(templeId);
        if (!temple) return;

        document.getElementById('donate-temple-id').value = templeId;
        document.getElementById('donate-temple-name').value = temple.name;
        document.getElementById('donate-amount').max = temple.fund_needed;
        document.getElementById('donate-amount').placeholder = `Max: ${formatCurrency(temple.fund_needed)}`;
        uiService.showModal('donate-modal');
    },

    showTempleModal: (templeId = null) => {
        const title = document.getElementById('temple-modal-title');
        const form = document.getElementById('temple-form');
        
        if (templeId) {
            // Edit mode
            const temple = apiService.temples.getById(templeId);
            if (!temple) return;
            
            title.innerHTML = '<i class="fas fa-edit"></i> Edit Temple';
            document.getElementById('temple-id').value = temple.id;
            document.getElementById('temple-modal-name').value = temple.name;
            document.getElementById('temple-modal-description').value = temple.description;
            document.getElementById('temple-modal-location').value = temple.location;
            document.getElementById('temple-modal-fund-needed').value = temple.fund_needed;
            document.getElementById('temple-modal-images').value = temple.images.join('\n');
        } else {
            // Add mode
            title.innerHTML = '<i class="fas fa-temple"></i> Add Temple';
            form.reset();
            document.getElementById('temple-id').value = '';
        }
        
        uiService.showModal('temple-modal');
    },

    renderTransactions: () => {
        const transactionsContent = document.getElementById('transactions-content');
        let transactions = [];

        if (authService.currentUser) {
            if (authService.currentUser.role === 'donor') {
                transactions = apiService.transactions.getByDonor(authService.currentUser.id);
            } else if (authService.currentUser.role === 'temple_member') {
                const temple = apiService.temples.getByOwner(authService.currentUser.id)[0];
                if (temple) {
                    transactions = apiService.transactions.getByTemple(temple.id);
                }
            }
        }

        if (transactions.length === 0) {
            transactionsContent.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>No Transactions Found</h3>
                    <p>${authService.currentUser ? 'You have no transactions yet.' : 'Log in to view your transaction history.'}</p>
                </div>
            `;
            return;
        }

        // Sort by timestamp (newest first)
        transactions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        let html = '<div class="enhanced-card"><table><thead><tr><th>Date</th><th>Amount</th>';

        if (authService.currentUser.role === 'donor') {
            html += '<th>Temple</th>';
        } else if (authService.currentUser.role === 'temple_member') {
            html += '<th>Donor</th>';
        }

        html += '<th>Payment Method</th><th>Message</th></tr></thead><tbody>';

        transactions.forEach(transaction => {
            const date = new Date(transaction.timestamp).toLocaleDateString();
            const amount = formatCurrency(transaction.amount);
            
            let additionalInfo = '';
            if (authService.currentUser.role === 'donor') {
                const temple = apiService.temples.getById(transaction.templeId);
                additionalInfo = `<td>${temple ? temple.name : 'Unknown Temple'}</td>`;
            } else if (authService.currentUser.role === 'temple_member') {
                const donor = apiService.users.getById(transaction.donorId);
                additionalInfo = `<td>${donor ? (donor.displayName || donor.username) : 'Anonymous'}</td>`;
            }

            html += `
                <tr>
                    <td>${date}</td>
                    <td><strong>${amount}</strong></td>
                    ${additionalInfo}
                    <td>${transaction.paymentMethod}</td>
                    <td>${transaction.message || '-'}</td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        transactionsContent.innerHTML = html;
    },

    renderDashboard: () => {
        const dashboardContent = document.getElementById('dashboard-content');
        
        if (!authService.currentUser) {
            dashboardContent.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-tachometer-alt"></i>
                    <h3>Dashboard Unavailable</h3>
                    <p>Please log in to view your dashboard.</p>
                </div>
            `;
            return;
        }

        if (authService.currentUser.role === 'donor') {
            const transactions = apiService.transactions.getByDonor(authService.currentUser.id);
            const totalDonated = transactions.reduce((sum, tx) => sum + tx.amount, 0);
            const templesSupported = [...new Set(transactions.map(tx => tx.templeId))].length;

            dashboardContent.innerHTML = `
                <div class="profile-header">
                    <div class="profile-avatar" style="background: ${authService.currentUser.avatarColor}">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="profile-info">
                        <h2>${authService.currentUser.displayName || authService.currentUser.username}</h2>
                        <p>Generous Donor</p>
                    </div>
                </div>
                <div class="dashboard-stats">
                    <div class="stat-card">
                        <div class="stat-value">${formatCurrency(totalDonated)}</div>
                        <div class="stat-label">Total Donated</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${templesSupported}</div>
                        <div class="stat-label">Temples Supported</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${transactions.length}</div>
                        <div class="stat-label">Total Donations</div>
                    </div>
                </div>
                <h2 class="page-title"><i class="fas fa-history"></i> Recent Donations</h2>
            `;

            // Show recent transactions
            const recentTransactions = transactions
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 5);

            if (recentTransactions.length > 0) {
                let html = '<div class="enhanced-card"><table><thead><tr><th>Date</th><th>Amount</th><th>Temple</th><th>Message</th></tr></thead><tbody>';
                
                recentTransactions.forEach(transaction => {
                    const date = new Date(transaction.timestamp).toLocaleDateString();
                    const temple = apiService.temples.getById(transaction.templeId);
                    
                    html += `
                        <tr>
                            <td>${date}</td>
                            <td><strong>${formatCurrency(transaction.amount)}</strong></td>
                            <td>${temple ? temple.name : 'Unknown Temple'}</td>
                            <td>${transaction.message || '-'}</td>
                        </tr>
                    `;
                });
                
                html += '</tbody></table></div>';
                dashboardContent.innerHTML += html;
            } else {
                dashboardContent.innerHTML += `
                    <div class="empty-state">
                        <i class="fas fa-donate"></i>
                        <h3>No Donations Yet</h3>
                        <p>Start supporting temples by making your first donation!</p>
                        <button class="btn btn-accent pulse" style="margin-top: 1rem;" onclick="uiService.showPage('temples')">
                            <i class="fas fa-temple"></i> Browse Temples
                        </button>
                    </div>
                `;
            }
        } else if (authService.currentUser.role === 'temple_member') {
            const temple = apiService.temples.getByOwner(authService.currentUser.id)[0];
            
            if (!temple) {
                dashboardContent.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-temple"></i>
                        <h3>No Temple Found</h3>
                        <p>Please add a temple to get started.</p>
                        <button class="btn btn-primary pulse" style="margin-top: 1rem;" onclick="uiService.showTempleModal()">
                            <i class="fas fa-plus"></i> Add Temple
                        </button>
                    </div>
                `;
                return;
            }

            const transactions = apiService.transactions.getByTemple(temple.id);
            const progress = (temple.fund_received / (temple.fund_received + temple.fund_needed)) * 100;
            const isFullyFunded = temple.fund_needed <= 0;

            dashboardContent.innerHTML = `
                <div class="profile-header">
                    <div class="profile-avatar" style="background: ${authService.currentUser.avatarColor}">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="profile-info">
                        <h2>${authService.currentUser.displayName || authService.currentUser.username}</h2>
                        <p>Temple Member - ${temple.name}</p>
                    </div>
                </div>
                <div class="dashboard-stats">
                    <div class="stat-card">
                        <div class="stat-value">${formatCurrency(temple.fund_received)}</div>
                        <div class="stat-label">Total Received</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${formatCurrency(temple.fund_needed)}</div>
                        <div class="stat-label">Still Needed</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value">${transactions.length}</div>
                        <div class="stat-label">Total Donations</div>
                    </div>
                    ${isFullyFunded ? 
                        '<div class="stat-card"><div class="stat-value">✓</div><div class="stat-label">Fully Funded</div></div>' : 
                        `<div class="stat-card"><div class="stat-value">${Math.round(progress)}%</div><div class="stat-label">Funded</div></div>`}
                </div>
                <div class="enhanced-card">
                    <h2>${temple.name}</h2>
                    <p><i class="fas fa-map-marker-alt"></i> ${temple.location}</p>
                    <p>${temple.description}</p>
                    <div class="progress-container">
                        <div class="enhanced-progress">
                            <div class="enhanced-progress-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="progress-text">
                            <span>${formatCurrency(temple.fund_received)} raised</span>
                            <span>${formatCurrency(temple.fund_needed)} needed</span>
                        </div>
                    </div>
                </div>
                <h2 class="page-title"><i class="fas fa-history"></i> Recent Donations</h2>
            `;

            // Show recent transactions
            const recentTransactions = transactions
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 5);

            if (recentTransactions.length > 0) {
                let html = '<div class="enhanced-card"><table><thead><tr><th>Date</th><th>Amount</th><th>Donor</th><th>Message</th></tr></thead><tbody>';
                
                recentTransactions.forEach(transaction => {
                    const date = new Date(transaction.timestamp).toLocaleDateString();
                    const donor = apiService.users.getById(transaction.donorId);
                    
                    html += `
                        <tr>
                            <td>${date}</td>
                            <td><strong>${formatCurrency(transaction.amount)}</strong></td>
                            <td>${donor ? (donor.displayName || donor.username) : 'Anonymous'}</td>
                            <td>${transaction.message || '-'}</td>
                        </tr>
                    `;
                });
                
                html += '</tbody></table></div>';
                dashboardContent.innerHTML += html;
            } else {
                dashboardContent.innerHTML += `
                    <div class="empty-state">
                        <i class="fas fa-donate"></i>
                        <h3>No Donations Yet</h3>
                        <p>Your temple hasn't received any donations yet.</p>
                    </div>
                `;
            }
        }
    }
};

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    uiService.init();
});
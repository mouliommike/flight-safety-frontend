// Flight Safety Coach AI - Frontend Application
class FlightSafetyApp {
    constructor() {
        this.currentUser = null;
        this.API_BASE_URL = 'YOUR_GLITCH_BACKEND_URL_HERE'; // ← REPLACE THIS!
        this.initializeApp();
    }

    initializeApp() {
        this.initializeEventListeners();
        this.checkAuthentication();
    }

    initializeEventListeners() {
        // Navigation
        document.getElementById('loginBtn').addEventListener('click', () => this.showAuthModal('login'));
        document.getElementById('registerBtn').addEventListener('click', () => this.showAuthModal('register'));
        document.getElementById('startFreeBtn').addEventListener('click', () => this.showAuthModal('register'));
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());

        // Auth forms
        document.getElementById('showRegister').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthForm('register');
        });
        document.getElementById('showLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthForm('login');
        });

        // Form submissions
        document.getElementById('loginFormElement').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('registerFormElement').addEventListener('submit', (e) => this.handleRegister(e));

        // Chat
        document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('chatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });

        // Payment
        document.getElementById('upgradeBtn').addEventListener('click', () => this.showPaymentModal());
        document.getElementById('simulatePayment').addEventListener('click', () => this.handlePayment());

        // Modal closes
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => this.closeModals());
        });

        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModals();
            }
        });
    }

    checkAuthentication() {
        const userData = localStorage.getItem('fs_user');
        if (userData) {
            this.currentUser = JSON.parse(userData);
            this.showChatInterface();
        }
    }

    showAuthModal(type) {
        document.getElementById('authModal').style.display = 'block';
        this.showAuthForm(type);
    }

    showAuthForm(type) {
        if (type === 'login') {
            document.getElementById('loginForm').style.display = 'block';
            document.getElementById('registerForm').style.display = 'none';
        } else {
            document.getElementById('loginForm').style.display = 'none';
            document.getElementById('registerForm').style.display = 'block';
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await fetch(this.API_BASE_URL + '/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                localStorage.setItem('fs_user', JSON.stringify(data.user));
                this.closeModals();
                this.showChatInterface();
                this.showNotification('Login successful!', 'success');
            } else {
                this.showNotification(data.message || 'Login failed', 'error');
            }
        } catch (error) {
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const userType = document.getElementById('userType').value;

        try {
            const response = await fetch(this.API_BASE_URL + '/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name, email, password, userType })
            });

            const data = await response.json();

            if (response.ok) {
                this.currentUser = data.user;
                localStorage.setItem('fs_user', JSON.stringify(data.user));
                this.closeModals();
                this.showChatInterface();
                this.showNotification('Account created successfully!', 'success');
            } else {
                this.showNotification(data.message || 'Registration failed', 'error');
            }
        } catch (error) {
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    async sendMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) return;

        this.addMessage(message, 'user');
        input.value = '';

        try {
            const response = await fetch(this.API_BASE_URL + '/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    message, 
                    userId: this.currentUser?.id || 'guest'
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.addMessage(data.response, 'ai');
                this.updatePremiumStatus(data.isPremium);
            } else {
                this.addMessage('Sorry, I encountered an error. Please try again.', 'ai');
            }
        } catch (error) {
            this.addMessage('I\'m currently offline. In a real application, this would connect to our AI backend. Try: "Explain CRM" or "What is TEM?"', 'ai');
        }
    }

    addMessage(text, sender) {
        const messagesContainer = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        if (sender === 'ai') {
            messageDiv.innerHTML = `<strong>Flight Safety Coach:</strong> ${this.formatMessage(text)}`;
        } else {
            messageDiv.innerHTML = `<strong>You:</strong> ${text}`;
        }
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    formatMessage(text) {
        // Simple formatting for **bold** and line breaks
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
    }

    showChatInterface() {
        document.querySelector('nav').style.display = 'none';
        document.getElementById('home').style.display = 'none';
        document.getElementById('features').style.display = 'none';
        document.getElementById('pricing').style.display = 'none';
        document.querySelector('footer').style.display = 'none';
        
        document.getElementById('chatInterface').style.display = 'block';
        
        if (this.currentUser) {
            document.getElementById('userName').textContent = this.currentUser.name;
            this.updatePremiumStatus(this.currentUser.isPremium);
        }
    }

    updatePremiumStatus(isPremium) {
        const badge = document.getElementById('premiumBadge');
        if (isPremium) {
            badge.style.display = 'inline-block';
            if (this.currentUser) {
                this.currentUser.isPremium = true;
                localStorage.setItem('fs_user', JSON.stringify(this.currentUser));
            }
        } else {
            badge.style.display = 'none';
        }
    }

    showPaymentModal() {
        document.getElementById('paymentModal').style.display = 'block';
    }

    async handlePayment() {
        try {
            if (this.currentUser) {
                const response = await fetch(this.API_BASE_URL + '/api/upgrade-premium', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ userId: this.currentUser.id })
                });

                if (response.ok) {
                    this.closeModals();
                    this.updatePremiumStatus(true);
                    this.showNotification('🎉 Welcome to Premium! Full access unlocked.', 'success');
                }
            } else {
                this.showNotification('Please log in first', 'error');
            }
        } catch (error) {
            // Simulate successful payment for demo
            this.closeModals();
            this.updatePremiumStatus(true);
            this.showNotification('🎉 Welcome to Premium! Full access unlocked.', 'success');
        }
    }

    logout() {
        localStorage.removeItem('fs_user');
        this.currentUser = null;
        
        document.getElementById('chatInterface').style.display = 'none';
        document.querySelector('nav').style.display = 'block';
        document.getElementById('home').style.display = 'block';
        document.getElementById('features').style.display = 'block';
        document.getElementById('pricing').style.display = 'block';
        document.querySelector('footer').style.display = 'block';
        
        document.getElementById('chatMessages').innerHTML = `
            <div class="message ai">
                <strong>Flight Safety Coach:</strong> Welcome! I'm your virtual flight instructor. Ask me about CRM, TEM, human factors, or any aviation safety topic.
            </div>
        `;
    }

    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
        
        // Clear forms
        document.getElementById('loginFormElement').reset();
        document.getElementById('registerFormElement').reset();
    }

    showNotification(message, type) {
        // Simple notification
        alert(message);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new FlightSafetyApp();
});
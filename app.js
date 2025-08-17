// assets/js/app.js - Frontend JavaScript with API Integration
class SarkariPortal {
    constructor() {
        this.currentUser = null;
        this.authToken = localStorage.getItem('authToken');
        this.currentSection = 'home';
        this.posts = [];
        this.news = [];
        this.settings = {};
        
        // API Base URL - Update this with your deployed backend URL
        this.API_BASE_URL = window.location.hostname === 'localhost' 
            ? 'http://localhost:5000/api' 
            : 'https://your-backend-url.vercel.app/api'; // Replace with your actual backend URL
        
        this.init();
    }

    init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                this.setupApplication();
            });
        } else {
            this.setupApplication();
        }
    }

    async setupApplication() {
        console.log('🚀 Initializing Sarkari & Pvt.in portal...');
        
        try {
            await this.loadSettings();
            await this.loadPosts();
            await this.loadNews();
            this.setupEventListeners();
            this.setupNavigation();
            this.updateUI();
            this.startAutoRefresh();
            
            console.log('✅ Application initialized successfully');
        } catch (error) {
            console.error('❌ Error initializing application:', error);
            this.showError('Failed to load website data. Please refresh the page.');
        }
    }

    // API Helper Methods
    async apiCall(endpoint, options = {}) {
        try {
            const url = `${this.API_BASE_URL}${endpoint}`;
            const defaultOptions = {
                headers: {
                    'Content-Type': 'application/json',
                },
            };

            if (this.authToken) {
                defaultOptions.headers['Authorization'] = `Bearer ${this.authToken}`;
            }

            const response = await fetch(url, { ...defaultOptions, ...options });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'API request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // Data Loading Methods
    async loadSettings() {
        try {
            this.settings = await this.apiCall('/settings');
            this.updateSiteInfo();
        } catch (error) {
            console.error('Error loading settings:', error);
            // Use fallback settings
            this.settings = {
                title: 'Sarkari & Pvt.in',
                subtitle: 'Government & Private Jobs Portal',
                breakingNews: 'Latest job updates coming soon!',
                contactInfo: {
                    email: 'info@sarkaripvt.in',
                    phone: '+91-9876543210',
                    address: '123 Government Plaza, New Delhi - 110001, India'
                },
                donation: {
                    upiId: 'yourupi@okhdfcbank'
                }
            };
        }
    }

    async loadPosts() {
        try {
            this.posts = await this.apiCall('/posts?limit=20');
            this.renderPosts();
        } catch (error) {
            console.error('Error loading posts:', error);
            this.showError('Failed to load job posts');
        }
    }

    async loadNews() {
        try {
            this.news = await this.apiCall('/news?limit=10');
            this.renderNews();
        } catch (error) {
            console.error('Error loading news:', error);
            this.showError('Failed to load news');
        }
    }

    // UI Update Methods
    updateSiteInfo() {
        if (this.settings.title) {
            document.getElementById('site-title').textContent = this.settings.title;
            document.title = this.settings.title;
        }
        
        if (this.settings.subtitle) {
            document.getElementById('site-subtitle').textContent = this.settings.subtitle;
        }
        
        if (this.settings.breakingNews) {
            document.getElementById('breaking-news-text').textContent = this.settings.breakingNews;
        }

        // Update contact info
        if (this.settings.contactInfo) {
            const contact = this.settings.contactInfo;
            this.updateElementText('contact-email', contact.email);
            this.updateElementText('contact-phone', contact.phone);
            this.updateElementText('contact-address', contact.address);

            // Update social media links
            if (contact.socialMedia) {
                this.updateElementHref('social-facebook', contact.socialMedia.facebook);
                this.updateElementHref('social-twitter', contact.socialMedia.twitter);
                this.updateElementHref('social-instagram', contact.socialMedia.instagram);
                this.updateElementHref('social-telegram', contact.socialMedia.telegram);
                this.updateElementHref('social-youtube', contact.socialMedia.youtube);
            }
        }

        // Update donation info
        if (this.settings.donation) {
            const upiLink = document.getElementById('upi-link');
            if (upiLink && this.settings.donation.upiId) {
                upiLink.textContent = this.settings.donation.upiId;
                upiLink.href = `upi://pay?pa=${this.settings.donation.upiId}&pn=Sarkari%20Pvt&cu=INR`;
            }

            const qrImage = document.getElementById('qr-image');
            const qrPlaceholder = document.getElementById('qr-placeholder');
            if (this.settings.donation.qrImage) {
                qrImage.src = this.settings.donation.qrImage;
                qrImage.style.display = 'block';
                if (qrPlaceholder) qrPlaceholder.style.display = 'none';
            }
        }
    }

    updateElementText(id, text) {
        const element = document.getElementById(id);
        if (element && text) {
            element.textContent = text;
        }
    }

    updateElementHref(id, href) {
        const element = document.getElementById(id);
        if (element && href) {
            element.href = href;
        }
    }

    renderPosts() {
        const postsContainer = document.getElementById('posts-list');
        const jobsContainer = document.getElementById('jobs-list');
        
        if (!postsContainer && !jobsContainer) return;

        const postsHTML = this.posts.map(post => `
            <div class="post-card">
                <div class="post-category">${post.category}</div>
                <h3>${post.title}</h3>
                <div class="post-content">${this.truncateHTML(post.content, 150)}</div>
                <div class="post-meta">
                    <span class="post-date">${this.formatDate(post.createdAt)}</span>
                    ${post.tags ? `<span class="post-tags">${post.tags.join(', ')}</span>` : ''}
                </div>
                <button onclick="portal.viewPost('${post._id}')" class="btn btn--primary">Read More</button>
            </div>
        `).join('');

        if (postsContainer) postsContainer.innerHTML = postsHTML;
        if (jobsContainer) jobsContainer.innerHTML = postsHTML;
    }

    renderNews() {
        const newsContainer = document.getElementById('news-list');
        const newsCarousel = document.getElementById('news-carousel');
        
        if (!newsContainer && !newsCarousel) return;

        const newsHTML = this.news.map(item => `
            <div class="news-card">
                ${item.image ? `<img src="${item.image}" alt="${item.headline}" class="news-image">` : ''}
                <div class="news-content">
                    <h3>${item.headline}</h3>
                    <p>${item.summary}</p>
                    <div class="news-meta">
                        <span class="news-date">${this.formatDate(item.createdAt)}</span>
                    </div>
                    <button onclick="portal.viewNews('${item._id}')" class="btn btn--secondary">Read More</button>
                </div>
            </div>
        `).join('');

        if (newsContainer) newsContainer.innerHTML = newsHTML;
        if (newsCarousel) newsCarousel.innerHTML = newsHTML;
    }

    // Utility Methods
    truncateHTML(html, length) {
        const div = document.createElement('div');
        div.innerHTML = html;
        const text = div.textContent || div.innerText || '';
        return text.length > length ? text.substring(0, length) + '...' : text;
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    showError(message) {
        console.error(message);
        // You can implement a toast notification here
    }

    // Navigation and Event Handlers
    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.getAttribute('data-section') || link.getAttribute('href').substring(1);
                this.showSection(section);
            });
        });

        // Mobile navigation toggle
        const navToggle = document.getElementById('nav-toggle');
        const navList = document.getElementById('nav-list');
        if (navToggle && navList) {
            navToggle.addEventListener('click', () => {
                navList.classList.toggle('open');
            });
        }

        // Admin login
        const adminLoginBtn = document.querySelector('.admin-login-btn');
        if (adminLoginBtn) {
            adminLoginBtn.addEventListener('click', () => {
                this.showAdminLogin();
            });
        }

        // Search functionality
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchPosts(e.target.value);
            });
        }

        // Category filter
        const categoryFilter = document.getElementById('category-filter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', (e) => {
                this.filterPosts(e.target.value);
            });
        }
    }

    setupNavigation() {
        // Set initial section
        const hash = window.location.hash.substring(1) || 'home';
        this.showSection(hash);

        // Handle browser navigation
        window.addEventListener('hashchange', () => {
            const section = window.location.hash.substring(1) || 'home';
            this.showSection(section);
        });
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(sectionName);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Update navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        const activeLink = document.querySelector(`[data-section="${sectionName}"], [href="#${sectionName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        this.currentSection = sectionName;
        window.location.hash = sectionName;
    }

    // Admin Functions
    async showAdminLogin() {
        const username = prompt('Admin Username:');
        const password = prompt('Admin Password:');

        if (!username || !password) return;

        try {
            const response = await this.apiCall('/admin/login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });

            this.authToken = response.token;
            localStorage.setItem('authToken', this.authToken);
            this.currentUser = response.user;
            
            alert('Login successful! Admin features are now available.');
            this.showAdminPanel();
        } catch (error) {
            alert('Login failed: ' + error.message);
        }
    }

    showAdminPanel() {
        // Implement admin panel UI
        console.log('Admin panel not implemented in this version');
        alert('Admin panel will be available in the full version. For now, you can manage content through the API.');
    }

    // Search and Filter
    async searchPosts(query) {
        if (!query.trim()) {
            await this.loadPosts();
            return;
        }

        try {
            this.posts = await this.apiCall(`/posts?search=${encodeURIComponent(query)}`);
            this.renderPosts();
        } catch (error) {
            console.error('Search error:', error);
        }
    }

    async filterPosts(category) {
        try {
            const url = category ? `/posts?category=${encodeURIComponent(category)}` : '/posts';
            this.posts = await this.apiCall(url);
            this.renderPosts();
        } catch (error) {
            console.error('Filter error:', error);
        }
    }

    // Auto-refresh for real-time updates
    startAutoRefresh() {
        // Refresh data every 5 minutes
        setInterval(async () => {
            try {
                await this.loadSettings();
                await this.loadPosts();
                await this.loadNews();
                console.log('🔄 Data refreshed automatically');
            } catch (error) {
                console.error('Auto-refresh error:', error);
            }
        }, 5 * 60 * 1000); // 5 minutes
    }

    // View individual post/news
    async viewPost(postId) {
        try {
            const post = this.posts.find(p => p._id === postId);
            if (post) {
                this.showModal('Post Details', post.content);
            }
        } catch (error) {
            console.error('Error viewing post:', error);
        }
    }

    async viewNews(newsId) {
        try {
            const news = this.news.find(n => n._id === newsId);
            if (news) {
                this.showModal(news.headline, news.content);
            }
        } catch (error) {
            console.error('Error viewing news:', error);
        }
    }

    showModal(title, content) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'flex';
        modal.innerHTML = `
            <div class="modal-content large">
                <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
                <h2>${title}</h2>
                <div class="modal-body">${content}</div>
            </div>
        `;
        document.body.appendChild(modal);

        // Close on backdrop click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    updateUI() {
        // Update stats
        const postsCountEl = document.getElementById('posts-count');
        const newsCountEl = document.getElementById('news-count');
        
        if (postsCountEl) postsCountEl.textContent = this.posts.length;
        if (newsCountEl) newsCountEl.textContent = this.news.length;
    }
}

// Initialize the application
let portal;

// Wait for DOM to load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        portal = new SarkariPortal();
    });
} else {
    portal = new SarkariPortal();
}

// Make portal globally available for onclick handlers
window.portal = portal;
/**
 * Navigation Component
 * Provides a consistent navigation experience across all pages
 * Includes updated menu with social features
 */
class Navigation {
    constructor() {
        this.navigationItems = [
            { name: 'Home', url: 'index.html', active: false },
            { name: 'Challenges', url: 'challenges.html', active: false },
            { name: 'Leaderboard', url: 'leaderboard.html', active: false },
            { name: 'Community', url: 'community.html', active: false, isNew: false },
            { name: 'Group Challenges', url: 'group-challenges.html', active: false, isNew: false },
            { name: 'Verification Hub', url: 'verification-hub.html', active: false, isNew: true },
            { name: 'Marketplace', url: 'marketplace.html', active: false }
        ];
    }

    /**
     * Initialize the navigation component
     */
    init() {
        this.updateActiveState();
        this.render();
        this.bindEvents();
    }

    /**
     * Set the active state based on current page URL
     */
    updateActiveState() {
        const currentPage = window.location.pathname.split('/').pop();
        this.navigationItems.forEach(item => {
            item.active = item.url === currentPage;
        });
    }

    /**
     * Render the navigation in the header
     */
    render() {
        const navElement = document.querySelector('header nav');
        if (!navElement) return;

        const navList = document.createElement('ul');
        
        this.navigationItems.forEach(item => {
            const listItem = document.createElement('li');
            const link = document.createElement('a');
            link.href = item.url;
            link.textContent = item.name;
            
            if (item.active) {
                link.classList.add('active');
            }
            
            if (item.isNew) {
                const newBadge = document.createElement('span');
                newBadge.classList.add('new-feature-badge');
                newBadge.textContent = 'NEW';
                link.appendChild(newBadge);
                
                // Add styles for the new badge if they don't exist
                if (!document.getElementById('navigation-styles')) {
                    const styleElement = document.createElement('style');
                    styleElement.id = 'navigation-styles';
                    styleElement.textContent = `
                        .new-feature-badge {
                            display: inline-block;
                            background: linear-gradient(90deg, #0f3, #0ff);
                            color: #111;
                            font-size: 0.6rem;
                            padding: 2px 5px;
                            border-radius: 10px;
                            margin-left: 5px;
                            font-weight: bold;
                            vertical-align: top;
                            animation: pulse 2s infinite;
                        }
                        
                        @keyframes pulse {
                            0% { opacity: 1; }
                            50% { opacity: 0.7; }
                            100% { opacity: 1; }
                        }
                    `;
                    document.head.appendChild(styleElement);
                }
            }
            
            listItem.appendChild(link);
            navList.appendChild(listItem);
        });
        
        // Replace the existing navigation
        navElement.innerHTML = '';
        navElement.appendChild(navList);
    }

    /**
     * Bind events for navigation interactivity
     */
    bindEvents() {
        // Mobile navigation toggle (if needed)
        const mobileToggle = document.querySelector('.mobile-nav-toggle');
        if (mobileToggle) {
            mobileToggle.addEventListener('click', () => {
                const nav = document.querySelector('header nav');
                nav.classList.toggle('mobile-open');
            });
        }
    }
}

// Initialize navigation when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const navigation = new Navigation();
    navigation.init();
}); 
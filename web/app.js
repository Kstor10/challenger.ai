// Main application script for ChallengerAI SPA

import { getCurrentUser, getProfile, signOut } from './supabase.js';

const pageContent = document.getElementById('page-content');
const navLinks = document.querySelectorAll('nav .nav-link');
const userAvatar = document.querySelector('.user-avatar img');
const chcBalance = document.querySelector('.balance-amount');
const profileDropdownTrigger = document.getElementById('profile-dropdown-trigger');
const profileDropdown = document.querySelector('.profile-dropdown');
const logoutButton = document.getElementById('logout-button');

// --- ROUTING --- 

let currentUser = null;
let currentPage = '';
let routes = {};

// Set up routing for each page
function setupRoutes() {
    routes = {
        'home': { url: 'home.html', initFn: 'initHomePage' },
        'login': { url: 'login.html', initFn: 'initLoginPage' },
        'signup': { url: 'signup.html', initFn: 'initSignupPage' },
        'onboarding': { url: 'onboarding.html', initFn: 'initOnboardingPage' },
        'challenges': { url: 'challenges.html', initFn: 'initChallengesPage' },
        'community': { url: 'community.html', initFn: 'initCommunityPage' },
        'marketplace': { url: 'marketplace.html', initFn: 'initMarketplacePage' },
        'profile': { url: 'profile.html', initFn: 'initProfilePage' },
        'settings': { url: 'settings.html', initFn: 'initSettingsPage' },
        'group-challenges': { url: 'group-challenges.html', initFn: 'initGroupChallengesPage' },
        'ai-personalization': { url: 'ai-personalization.html', initFn: 'initAIPersonalizationPage' },
        'verification-hub': { url: 'verification-hub.html', initFn: 'initVerificationHubPage' },
        'support': { url: 'support.html', initFn: 'initSupportPage' },
        'privacy': { url: 'privacy.html', initFn: 'initPrivacyPage' },
        'terms': { url: 'terms-of-service.html', initFn: 'initTermsPage' },
        '404': { url: '404.html', initFn: 'init404Page' },
        'components-demo': { url: 'components-demo.html', initFn: null },
    };
}

// Stores initialization functions for each page
const pageInitializers = {};

// Load page content into the main container
async function loadPage(pageName) {
    // Set current page for reference
    currentPage = pageName;
    
    // Default to 'home' if no page specified
    if (!pageName) {
        pageName = 'home';
    }
    
    // Find page info from routes or default to 404
    const pageRoute = routes[pageName];
    if (!pageRoute) {
        console.error(`Page route not found for: ${pageName}`);
        loadPage('404');
        return;
    }
    
    try {
        // Display loading placeholder
        const pageContent = document.getElementById('page-content');
        pageContent.innerHTML = '<div class="loading-placeholder"><div class="spinner"></div><p>Loading...</p></div>';
        
        // Fetch page content
        const response = await fetch(pageRoute.url);
        if (!response.ok) {
            throw new Error(`Failed to load page: ${pageName}`);
        }
        
        const html = await response.text();
        
        // Use DOMParser to parse the HTML content
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // Extract and remove module scripts
        const moduleScripts = Array.from(doc.querySelectorAll('script[type="module"]'));
        const scriptContents = moduleScripts.map(script => {
            // Save the script content or source
            const content = script.src ? { src: script.src } : { code: script.textContent };
            // Remove from the document to avoid duplicates
            script.remove();
            return content;
        });
        
        // Find main content (either the main tag or body if no main)
        const mainContent = doc.querySelector('main') || doc.body;
        
        // Update page content with the new HTML
        pageContent.innerHTML = '';
        pageContent.appendChild(mainContent);
        
        // Add script elements for each extracted module script
        scriptContents.forEach(content => {
            const script = document.createElement('script');
            script.type = 'module';
            
            if (content.src) {
                script.src = content.src;
            } else {
                script.textContent = content.code;
            }
            
            document.body.appendChild(script);
        });
        
        // Update active state in navigation
        updateActiveNavLink(pageName);
        
        // Call page-specific initializer if it exists
        if (pageRoute.initFn && typeof window[pageRoute.initFn] === 'function') {
            window[pageRoute.initFn](currentUser);
        }
        
        // Scroll to top when loading a new page
        window.scrollTo(0, 0);
    } catch (error) {
        console.error('Error loading page:', error);
        pageContent.innerHTML = `
            <div class="error-placeholder">
                <div class="error-icon">⚠️</div>
                <h2>Error Loading Page</h2>
                <p>${error.message}</p>
                <button onclick="loadPage('home')" class="primary-button">Return Home</button>
            </div>
        `;
    }
}

// Update active navigation link
function updateActiveNavLink(pageName) {
    // Remove active class from all navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Add active class to the current page link (might be in main nav or dropdown)
    const mainNavLink = document.querySelector(`.nav-link[href="#${pageName}"]`);
    if (mainNavLink) {
        mainNavLink.classList.add('active');
        
        // If this link is in a dropdown, also make the dropdown trigger active
        const parentDropdown = mainNavLink.closest('.more-menu');
        if (parentDropdown) {
            const dropdownTrigger = document.querySelector('.more-menu-trigger');
            if (dropdownTrigger) {
                dropdownTrigger.classList.add('active');
            }
        }
    }
    
    // Update page title
    document.title = `${pageName.charAt(0).toUpperCase() + pageName.slice(1)} | Challenger.ai`;
}

async function router() {
    // Get the hash, remove the leading #
    const hash = window.location.hash.substring(1);
    const pageName = hash || 'home'; // Default to 'home' if hash is empty

    console.log(`Routing to page: ${pageName}`);

    // Check authentication for protected routes before loading
    const user = await checkAuthStatus(); // Gets current user status
    
    // Define which routes require authentication
    const protectedRoutes = [
        'challenges', 
        'community', 
        'profile', 
        'settings', 
        'marketplace', 
        'leaderboard', 
        'group-challenges',
        'ai-personalization',
        'verification-hub'
    ]; 
    
    // Routes only for non-authenticated users
    const publicOnlyRoutes = ['login', 'onboarding']; 

    // If trying to access a protected route without being logged in
    if (protectedRoutes.includes(pageName) && !user) {
        console.log('User not authenticated, redirecting to login.');
        window.location.hash = '#login'; // Redirect to login
        return; // Stop further processing
    }
    
    // If already logged in but trying to access login/signup pages
    if (publicOnlyRoutes.includes(pageName) && user) {
        console.log('User already authenticated, redirecting to home.');
        window.location.hash = '#home'; // Redirect logged-in users away from login/signup
        return;
    }

    await loadPage(pageName);
    updateActiveNavLink(pageName);
}

// --- AUTHENTICATION & UI UPDATES --- 

async function checkAuthStatus() {
    try {
        const { data: userSession, error } = await getCurrentUser(); 
        if (error && error.message !== 'No current user') { // Ignore 'No current user' error as it's expected
            console.error('Error fetching user:', error);
            currentUser = null;
        } else {
            currentUser = userSession; // Can be null if not logged in
        }
        
        updateGlobalUI(currentUser);
        return currentUser;
    } catch (err) {
        console.error('Catch block: Error checking auth status:', err);
        currentUser = null;
        updateGlobalUI(null);
        return null;
    }
}

async function updateGlobalUI(user) {
    const loginButton = document.getElementById('login-button');

    if (user) {
        // User is logged in
        if (profileDropdownTrigger) profileDropdownTrigger.style.display = 'block';
        if (chcBalance) chcBalance.closest('.chc-balance').style.display = 'flex'; // Show balance
        if (loginButton) loginButton.style.display = 'none'; // Hide login button

        // Attempt to load profile for avatar and balance
        try {
            const { data: profile, error } = await getProfile(user.id);
            if (profile && !error) {
                userAvatar.src = profile.avatar_url || `https://i.pravatar.cc/150?u=${user.id}`; 
                chcBalance.textContent = profile.token_balance || '0';
            } else {
                 userAvatar.src = `https://i.pravatar.cc/150?u=${user.id}`; // Fallback avatar
                 chcBalance.textContent = '0';
                 if(error) console.log('Could not load profile data:', error.message)
            }
        } catch (profileError) {
            console.error('Error loading profile for UI:', profileError);
            userAvatar.src = `https://i.pravatar.cc/150?u=${user.id}`; // Fallback avatar
            chcBalance.textContent = '0';
        }

    } else {
        // User is logged out
        userAvatar.src = 'https://i.pravatar.cc/150?img=1'; // Default/Placeholder avatar
        chcBalance.textContent = '0';
        chcBalance.closest('.chc-balance').style.display = 'none'; // Hide balance
        profileDropdownTrigger.style.display = 'none'; // Hide dropdown trigger
        profileDropdown.classList.remove('active'); // Ensure dropdown is closed
        if (loginButton) loginButton.style.display = 'block'; // Show login button
    }
}

async function handleLogout() {
    console.log('Logging out...');
    try {
        const { error } = await signOut();
        if (error) throw error;
        currentUser = null;
        updateGlobalUI(null);
        window.location.hash = '#login'; // Redirect to login page after logout
        // No need to reload, router will handle the hash change
    } catch (error) {
        console.error('Error signing out:', error);
        showNotification('Failed to sign out. Please try again.', 'error');
    }
}

// --- PAGE INITIALIZERS (One for each page) ---

pageInitializers['home'] = async () => {
    console.log('Initializing Home page...');
    // Home page specific code
    if (typeof updateTimer === 'function') updateTimer();
    if (typeof setupChallengeButtons === 'function') setupChallengeButtons();
    if (typeof addNeonFlickerEffect === 'function') addNeonFlickerEffect();
};

pageInitializers['challenges'] = async () => {
    console.log('Initializing Challenges page...');
    // Challenges page specific code
};

pageInitializers['community'] = async () => {
    console.log('Initializing Community page...');
    try {
        // Import and run community page initialization
        const communityModule = await import('./community-service.js'); 
        if (communityModule) {
            console.log('Community service module loaded');
        }
    } catch (error) {
        console.error('Failed to load community service module:', error);
    }
};

pageInitializers['leaderboard'] = async () => {
    console.log('Initializing Leaderboard page...');
    // Leaderboard specific initialization
};

pageInitializers['marketplace'] = async () => {
    console.log('Initializing Marketplace page...');
    // Marketplace specific initialization
};

pageInitializers['profile'] = async () => {
    console.log('Initializing Profile page...');
    // Profile specific initialization
};

pageInitializers['settings'] = async () => {
    console.log('Initializing Settings page...');
    // Settings specific initialization
    
    // Handle sidebar navigation if it exists
    const sidebarItems = document.querySelectorAll('.sidebar-item');
    const settingsSections = document.querySelectorAll('.settings-section');
    
    if (sidebarItems.length > 0) {
        sidebarItems.forEach(item => {
            item.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Get the target section ID from the href attribute
                const targetId = this.getAttribute('href').substring(1);
                
                // Remove active class from all sidebar items and sections
                sidebarItems.forEach(item => item.classList.remove('active'));
                settingsSections.forEach(section => section.classList.remove('active'));
                
                // Add active class to clicked item and corresponding section
                this.classList.add('active');
                document.getElementById(targetId).classList.add('active');
            });
        });
    }
};

pageInitializers['login'] = async () => {
    console.log('Initializing Login page...');
    // Login page specific initialization
    
    // Find login form elements
    const loginForm = document.querySelector('.login-form');
    const signupForm = document.querySelector('.signup-form');
    const loginToggle = document.querySelector('.login-toggle');
    const signupToggle = document.querySelector('.signup-toggle');
    
    // Setup toggle between login and signup forms if they exist
    if (loginToggle && signupToggle) {
        loginToggle.addEventListener('click', (e) => {
            e.preventDefault();
            loginForm.classList.add('active');
            signupForm.classList.remove('active');
            loginToggle.classList.add('active');
            signupToggle.classList.remove('active');
        });
        
        signupToggle.addEventListener('click', (e) => {
            e.preventDefault();
            loginForm.classList.remove('active');
            signupForm.classList.add('active');
            loginToggle.classList.remove('active');
            signupToggle.classList.add('active');
        });
    }
};

pageInitializers['onboarding'] = async () => {
    console.log('Initializing Onboarding page...');
    // Onboarding specific initialization
    
    // Handle onboarding navigation if it exists
    const nextButtons = document.querySelectorAll('.next-button');
    const backButtons = document.querySelectorAll('.back-button');
    const onboardingSteps = document.querySelectorAll('.onboarding-step');
    
    if (nextButtons.length > 0) {
        nextButtons.forEach(button => {
            button.addEventListener('click', function() {
                const currentStep = this.closest('.onboarding-step');
                const currentIndex = Array.from(onboardingSteps).indexOf(currentStep);
                
                if (currentIndex < onboardingSteps.length - 1) {
                    // Hide current step
                    currentStep.classList.remove('active');
                    // Show next step
                    onboardingSteps[currentIndex + 1].classList.add('active');
                }
            });
        });
    }
    
    if (backButtons.length > 0) {
        backButtons.forEach(button => {
            button.addEventListener('click', function() {
                const currentStep = this.closest('.onboarding-step');
                const currentIndex = Array.from(onboardingSteps).indexOf(currentStep);
                
                if (currentIndex > 0) {
                    // Hide current step
                    currentStep.classList.remove('active');
                    // Show previous step
                    onboardingSteps[currentIndex - 1].classList.add('active');
                }
            });
        });
    }
};

pageInitializers['group-challenges'] = async () => {
    console.log('Initializing Group Challenges page...');
    // Group Challenges specific initialization
};

pageInitializers['ai-personalization'] = async () => {
    console.log('Initializing AI Personalization page...');
    // AI Personalization specific initialization
};

pageInitializers['verification-hub'] = async () => {
    console.log('Initializing Verification Hub page...');
    // Verification Hub specific initialization
};

pageInitializers['ai-chat'] = async () => {
    console.log('Initializing AI Chat page...');
    // AI Chat specific initialization
    
    // Import AI chat service if available
    try {
        const aiService = await import('./ai-service.js');
        if (aiService) {
            console.log('AI Service module loaded');
        }
    } catch (error) {
        console.error('Failed to load AI service module:', error);
    }
};

pageInitializers['privacy'] = async () => {
    console.log('Initializing Privacy Policy page...');
    // Privacy policy specific initialization if needed
};

pageInitializers['terms'] = async () => {
    console.log('Initializing Terms of Service page...');
    // Terms of service specific initialization if needed
};

pageInitializers['support'] = async () => {
    console.log('Initializing Support page...');
    
    // Handle support navigation
    const navLinks = document.querySelectorAll('.support-nav a');
    const supportSections = document.querySelectorAll('.support-section');
    
    if (navLinks && supportSections) {
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Get the target section ID
                const targetId = this.getAttribute('href').substring(1);
                
                // Remove active class from all sections and links
                supportSections.forEach(section => section.classList.remove('active'));
                navLinks.forEach(link => link.classList.remove('active'));
                
                // Add active class to target section and clicked link
                document.getElementById(targetId)?.classList.add('active');
                this.classList.add('active');
            });
        });
    }
    
    // FAQ accordions
    const faqItems = document.querySelectorAll('.faq-item h3');
    if (faqItems) {
        faqItems.forEach(item => {
            item.addEventListener('click', function() {
                this.parentElement.classList.toggle('active');
            });
        });
    }
    
    // Form submission handling
    const supportForm = document.getElementById('support-form');
    if (supportForm) {
        supportForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(supportForm);
            let formValues = {};
            
            for (let [key, value] of formData.entries()) {
                formValues[key] = value;
            }
            
            console.log('Support form submitted:', formValues);
            
            // Show success message
            supportForm.innerHTML = `
                <div class="success-message">
                    <h3>Message Sent!</h3>
                    <p>Thank you for contacting us. We'll respond to your inquiry within 24-48 hours.</p>
                </div>
            `;
            
            // Simulate submission with notification
            showNotification('Your message has been sent successfully!', 'success');
        });
    }
};

pageInitializers['404'] = async () => {
    console.log('Initializing 404 page...');
    // 404 specific initialization
    
    // Add a click handler to the primary button to return home
    const homeButton = document.querySelector('.not-found .primary-button');
    if (homeButton) {
        homeButton.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.hash = '#'; // Go to home
        });
    }
};

// --- GENERAL UI & EVENT LISTENERS --- 

function initUserDropdown() {
    if (profileDropdownTrigger) {
        profileDropdownTrigger.addEventListener('click', (e) => {
             e.stopPropagation(); // Prevent click from immediately closing dropdown
             if (currentUser) { // Only toggle if logged in
                profileDropdown.classList.toggle('active');
             }
        });
    }
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (profileDropdown && profileDropdown.classList.contains('active') && !profileDropdownTrigger.contains(e.target)) {
            profileDropdown.classList.remove('active');
        }
    });
}

function initLogoutButton() {
    if (logoutButton) {
        logoutButton.addEventListener('click', (e) => {
            e.preventDefault();
            handleLogout();
        });
    }
}

function initGlobalNavigation() {
    // Handle the "More" dropdown menu
    const moreMenuTrigger = document.querySelector('.more-menu-trigger');
    const moreMenu = document.querySelector('.more-menu');
    
    if (moreMenuTrigger && moreMenu) {
        moreMenuTrigger.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent document click from immediately closing it
            moreMenu.classList.toggle('active');
            moreMenuTrigger.classList.toggle('active');
        });
        
        // Close the more menu when clicking elsewhere
        document.addEventListener('click', (e) => {
            if (!moreMenuTrigger.contains(e.target) && !moreMenu.contains(e.target)) {
                moreMenu.classList.remove('active');
                moreMenuTrigger.classList.remove('active');
            }
        });
        
        // Add active class to parent list item when a dropdown link is active
        const moreLinkActive = moreMenu.querySelector('.nav-link.active');
        if (moreLinkActive) {
            moreMenuTrigger.classList.add('active');
        }
    }
    
    // Mobile menu toggle
    const mobileMenuTrigger = document.querySelector('.mobile-menu-trigger');
    const navMenu = document.querySelector('nav ul');
    
    if (mobileMenuTrigger && navMenu) {
        mobileMenuTrigger.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            mobileMenuTrigger.classList.toggle('active');
            
            // Change the menu icon
            if (navMenu.classList.contains('active')) {
                mobileMenuTrigger.textContent = '×'; // Close icon
                mobileMenuTrigger.style.fontSize = '24px';
                // Lock body scroll when menu is open
                document.body.style.overflow = 'hidden';
            } else {
                mobileMenuTrigger.textContent = '≡'; // Menu icon
                mobileMenuTrigger.style.fontSize = '28px';
                // Restore body scroll when menu is closed
                document.body.style.overflow = '';
            }
        });
        
        // Close mobile menu when a link is clicked
        const navLinks = navMenu.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                mobileMenuTrigger.classList.remove('active');
                mobileMenuTrigger.textContent = '≡';
                document.body.style.overflow = '';
            });
        });
        
        // Close mobile menu on window resize to desktop size
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768 && navMenu.classList.contains('active')) {
                navMenu.classList.remove('active');
                mobileMenuTrigger.classList.remove('active');
                mobileMenuTrigger.textContent = '≡';
                document.body.style.overflow = '';
            }
        });
    }
    
    // Close more menu when clicking on a link inside it
    moreMenu?.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') {
            moreMenu.classList.remove('active');
            moreMenuTrigger?.classList.remove('active');
            
            // Also close mobile menu if we're on mobile
            if (window.innerWidth <= 768) {
                navMenu?.classList.remove('active');
                mobileMenuTrigger?.classList.remove('active');
                mobileMenuTrigger.textContent = '≡';
                document.body.style.overflow = '';
            }
        }
    });
}

// Add a function to show notifications
function showNotification(message, type = 'info', duration = 5000) {
    // Create notification container if it doesn't exist
    let notificationContainer = document.getElementById('notification-container');
    
    if (!notificationContainer) {
        notificationContainer = document.createElement('div');
        notificationContainer.id = 'notification-container';
        document.body.appendChild(notificationContainer);
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    // Add notification content
    notification.innerHTML = `
        <div class="notification-icon">${getNotificationIcon(type)}</div>
        <div class="notification-message">${message}</div>
        <button class="notification-close">×</button>
    `;
    
    // Add to container
    notificationContainer.appendChild(notification);
    
    // Add animations
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Set up auto-removal
    const timeout = setTimeout(() => {
        closeNotification(notification);
    }, duration);
    
    // Set up close button
    const closeButton = notification.querySelector('.notification-close');
    closeButton.addEventListener('click', () => {
        clearTimeout(timeout);
        closeNotification(notification);
    });
    
    // Return the notification element in case the caller needs to manipulate it
    return notification;
}

function closeNotification(notification) {
    notification.classList.remove('show');
    notification.classList.add('hide');
    
    // Remove from DOM after animation completes
    setTimeout(() => {
        if (notification.parentElement) {
            notification.parentElement.removeChild(notification);
        }
    }, 300); // Match transition duration
}

function getNotificationIcon(type) {
    switch (type) {
        case 'success':
            return '✅';
        case 'error':
            return '❌';
        case 'warning':
            return '⚠️';
        case 'info':
        default:
            return 'ℹ️';
    }
}

// Make the notification function globally available
window.showNotification = showNotification;

// --- INITIALIZATION --- 

async function initializeApp() {
    console.log('DOM Content Loaded. Initializing SPA...');

    // Initialize global UI components
    initUserDropdown();
    initLogoutButton();
    initGlobalNavigation();
    initAIChat();
    // other initializations...

    // Initial route load
    await router();

    // Listen for hash changes to handle navigation
    window.addEventListener('hashchange', router);

    console.log('SPA Initialized.');
}

function initAIChat() {
    // Initialize the AI chat button in the footer
    const aiChatButton = document.querySelector('.ai-chat-button');
    if (aiChatButton) {
        aiChatButton.addEventListener('click', function() {
            // Check if we have a global openAIChatModal function from the component
            if (typeof window.openAIChatModal === 'function') {
                window.openAIChatModal();
            } else {
                // If not, let's try to dynamically load the AI chat component
                const chatScript = document.createElement('script');
                chatScript.src = 'components/ai-chat-modal.js';
                chatScript.onload = function() {
                    // Once loaded, try to open the modal
                    if (typeof window.openAIChatModal === 'function') {
                        window.openAIChatModal();
                    } else {
                        console.error('AI chat modal function not found');
                        showNotification('Chat functionality is currently unavailable', 'error');
                    }
                };
                chatScript.onerror = function() {
                    console.error('Failed to load AI chat component');
                    showNotification('Chat functionality is currently unavailable', 'error');
                };
                document.body.appendChild(chatScript);
            }
        });
    }
}

// Global utility functions for buttons
function setButtonLoading(button, isLoading = true) {
    if (!button) return;
    
    const loader = button.querySelector('.button-loader');
    const text = button.querySelector('.button-text');
    
    if (isLoading) {
        button.disabled = true;
        button.classList.add('loading');
        if (loader) loader.style.display = 'inline-block';
        if (text) text.style.opacity = '0.5';
    } else {
        button.disabled = false;
        button.classList.remove('loading');
        if (loader) loader.style.display = 'none';
        if (text) text.style.opacity = '1';
    }
}

function showFormStatus(formContainer, type, message) {
    const existingStatus = formContainer.querySelector('.form-status');
    
    // Remove existing status if present
    if (existingStatus) {
        existingStatus.remove();
    }
    
    const statusElement = document.createElement('div');
    statusElement.className = `form-status ${type}`;
    statusElement.textContent = message;
    
    // Insert after the form
    formContainer.appendChild(statusElement);
    
    // Auto-remove success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            statusElement.remove();
        }, 5000);
    }
}

// Function to initialize page-specific functionality
function initializeApp() {
    // Event listener for when the DOM content is loaded
    document.addEventListener('DOMContentLoaded', () => {
        // Initialize login page functionality
        setupRoutes();
        initGlobalNavigation();
        
        // Set up link click handlers for navigation
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                // Check if the link is internal navigation
                if (link.getAttribute('href').startsWith('#')) {
                    e.preventDefault();
                    const targetPage = link.getAttribute('href').substring(1);
                    loadPage(targetPage);
                    // Update the URL without reloading the page
                    window.history.pushState({page: targetPage}, targetPage, `#${targetPage}`);
                }
            });
        });
        
        // Handle initial page load based on hash or default to home
        const initialPage = window.location.hash ? window.location.hash.substring(1) : 'home';
        loadPage(initialPage);
        
        // Listen for back/forward browser navigation
        window.addEventListener('popstate', (event) => {
            const page = event.state?.page || 'home';
            loadPage(page);
        });
        
        // Initialize AI Chat Modal
        initAIChatModal();
        
        // Update global UI elements based on authentication state
        updateGlobalUI();
    });
}

// Initialize the app
initializeApp(); 
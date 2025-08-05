// Settings Page Functionality
document.addEventListener('DOMContentLoaded', function() {
    // Handle settings sidebar navigation
    const sidebarItems = document.querySelectorAll('.sidebar-item');
    const settingsSections = document.querySelectorAll('.settings-section');
    
    // Only proceed if we're on the settings page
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
                
                // Update URL hash for navigation (optional)
                window.location.hash = targetId;
            });
        });
        
        // Check for hash in URL on page load to navigate to correct tab
        if (window.location.hash) {
            const hash = window.location.hash.substring(1);
            const targetLink = document.querySelector(`.sidebar-item[href="#${hash}"]`);
            if (targetLink) {
                targetLink.click();
            }
        }
    }
    
    // Handle tag input functionality
    const tagInput = document.querySelector('.tag-input');
    if (tagInput) {
        tagInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && this.value.trim() !== '') {
                e.preventDefault();
                
                // Create new tag element
                const tagContainer = this.closest('.tag-selector');
                const newTag = document.createElement('div');
                newTag.className = 'selected-tag';
                newTag.innerHTML = `${this.value.trim()}<span class="remove-tag">×</span>`;
                
                // Insert before the input
                tagContainer.insertBefore(newTag, this);
                
                // Clear input
                this.value = '';
                
                // Add event listener to remove button
                newTag.querySelector('.remove-tag').addEventListener('click', function() {
                    this.parentElement.remove();
                });
            }
        });
        
        // Add event listeners to existing remove tag buttons
        document.querySelectorAll('.remove-tag').forEach(button => {
            button.addEventListener('click', function() {
                this.parentElement.remove();
            });
        });
    }
    
    // Handle save button actions with visual feedback
    const saveButtons = document.querySelectorAll('.save-button');
    saveButtons.forEach(button => {
        button.addEventListener('click', function() {
            const originalText = this.textContent;
            
            // Show saving state
            this.textContent = 'SAVING...';
            this.disabled = true;
            
            // Simulate saving (replace with actual save logic)
            setTimeout(() => {
                this.textContent = 'SAVED!';
                
                // Show success notification
                showNotification('Settings saved successfully!', 'success');
                
                // Reset button after a delay
                setTimeout(() => {
                    this.textContent = originalText;
                    this.disabled = false;
                }, 1500);
            }, 1000);
        });
    });
    
    // Payment method functionality
    const addPaymentButton = document.querySelector('.add-payment-button');
    if (addPaymentButton) {
        addPaymentButton.addEventListener('click', function() {
            // In a real app, this would open a modal for payment information
            showNotification('Payment method dialog would open here', 'info');
        });
        
        // Remove payment method
        document.querySelectorAll('.remove-button').forEach(button => {
            button.addEventListener('click', function() {
                // Confirm before removing
                if (confirm('Are you sure you want to remove this payment method?')) {
                    this.closest('.payment-method').remove();
                    showNotification('Payment method removed', 'success');
                }
            });
        });
    }
    
    // Wallet connection
    const connectButtons = document.querySelectorAll('.connect-button');
    if (connectButtons.length > 0) {
        connectButtons.forEach(button => {
            button.addEventListener('click', function() {
                const walletName = this.parentElement.querySelector('span').textContent;
                this.textContent = 'CONNECTING...';
                
                // Simulate connection (replace with actual wallet connection logic)
                setTimeout(() => {
                    this.textContent = 'CONNECTED';
                    this.style.background = 'rgba(0, 255, 0, 0.3)';
                    showNotification(`Connected to ${walletName} wallet`, 'success');
                    
                    // Update other wallet UI elements as needed
                }, 1500);
            });
        });
    }
    
    // Plan upgrade buttons
    const upgradeButtons = document.querySelectorAll('.plan-button.upgrade');
    if (upgradeButtons.length > 0) {
        upgradeButtons.forEach(button => {
            button.addEventListener('click', function() {
                const planName = this.closest('.plan-card').querySelector('h3').textContent;
                
                // Show confirmation dialog (in a real app, this would be a proper modal)
                if (confirm(`Upgrade to ${planName}? You will be charged accordingly.`)) {
                    showNotification(`Subscription upgraded to ${planName}`, 'success');
                }
            });
        });
    }
    
    // Profile picture change button
    const changePictureButton = document.querySelector('.profile-image-editor .action-button');
    if (changePictureButton) {
        changePictureButton.addEventListener('click', function() {
            // In a real app, this would open a file selector
            showNotification('Profile picture selection dialog would open here', 'info');
        });
    }
});

// Notification system
function showNotification(message, type = 'info') {
    // Create notification element if it doesn't exist
    let notification = document.querySelector('.notification');
    if (!notification) {
        notification = document.createElement('div');
        notification.className = 'notification';
        document.body.appendChild(notification);
    }
    
    // Set content and type
    notification.textContent = message;
    notification.className = `notification ${type}`;
    
    // Show notification
    notification.style.display = 'block';
    
    // Add animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Auto-hide after a delay
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.style.display = 'none';
        }, 300);
    }, 3000);
} 
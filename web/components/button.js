/**
 * Button Component
 * Reusable button with loading state for Challenger.ai
 */

// Button types: primary, secondary, tertiary, danger
// Sizes: small, medium, large
class ChallengerButton extends HTMLElement {
    constructor() {
        super();
        this._loading = false;
        this._disabled = false;
    }

    static get observedAttributes() {
        return ['type', 'size', 'loading', 'disabled', 'text'];
    }

    connectedCallback() {
        this.render();
        this.button = this.querySelector('button');
        this.loadingSpinner = this.querySelector('.button-loader');
        this.textElement = this.querySelector('.button-text');
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (oldValue !== newValue) {
            if (name === 'loading') {
                this._loading = newValue === 'true';
                this.updateLoadingState();
            } else if (name === 'disabled') {
                this._disabled = newValue === 'true';
                this.updateDisabledState();
            } else {
                this.render();
            }
        }
    }

    updateLoadingState() {
        if (!this.button || !this.loadingSpinner || !this.textElement) return;
        
        if (this._loading) {
            this.button.disabled = true;
            this.button.classList.add('loading');
            this.loadingSpinner.style.display = 'inline-block';
            this.textElement.style.opacity = '0.5';
        } else {
            this.button.disabled = this._disabled;
            this.button.classList.remove('loading');
            this.loadingSpinner.style.display = 'none';
            this.textElement.style.opacity = '1';
        }
    }

    updateDisabledState() {
        if (!this.button) return;
        this.button.disabled = this._disabled || this._loading;
    }

    render() {
        const type = this.getAttribute('type') || 'primary';
        const size = this.getAttribute('size') || 'medium';
        const text = this.getAttribute('text') || 'Button';
        this._loading = this.getAttribute('loading') === 'true';
        this._disabled = this.getAttribute('disabled') === 'true';

        this.innerHTML = `
            <button 
                class="challenger-button ${type} ${size} ${this._loading ? 'loading' : ''}"
                ${this._disabled || this._loading ? 'disabled' : ''}
            >
                <span class="button-text">${text}</span>
                <span class="button-loader"></span>
            </button>
        `;
    }
}

// Register the custom element
customElements.define('challenger-button', ChallengerButton);

// Export a helper function to create buttons programmatically
export function createButton(options = {}) {
    const button = document.createElement('challenger-button');
    
    if (options.type) button.setAttribute('type', options.type);
    if (options.size) button.setAttribute('size', options.size);
    if (options.text) button.setAttribute('text', options.text);
    if (options.loading) button.setAttribute('loading', options.loading.toString());
    if (options.disabled) button.setAttribute('disabled', options.disabled.toString());
    
    if (options.onClick) {
        button.addEventListener('click', options.onClick);
    }
    
    return button;
}

// Helper function to set loading state
export function setButtonLoading(buttonElement, isLoading = true) {
    if (buttonElement instanceof ChallengerButton) {
        buttonElement.setAttribute('loading', isLoading.toString());
    } else if (buttonElement) {
        // Support for normal buttons using the global function
        window.setButtonLoading(buttonElement, isLoading);
    }
} 
/**
 * Enhanced application logic for File Encryption Tool
 * Handles UI interactions, file operations, and coordinates with crypto module
 */
class FileEncryptionApp {
    constructor() {
        this.crypto = new ImageCrypto();
        this.currentFile = null;
        this.currentOperation = null;
        this.initializeElements();
        this.bindEvents();
    }

    /**
     * Initialize DOM element references
     */
    initializeElements() {
        // Tab elements
        this.tabButtons = document.querySelectorAll('.tab-button');
        this.tabContents = document.querySelectorAll('.tab-content');

        // Encrypt tab elements
        this.encryptUpload = document.getElementById('encrypt-upload');
        this.encryptFileInput = document.getElementById('encrypt-file-input');
        this.encryptPreview = document.getElementById('encrypt-preview');
        this.encryptPreviewImg = document.getElementById('encrypt-preview-img');
        this.encryptFilename = document.getElementById('encrypt-filename');
        this.encryptFilesize = document.getElementById('encrypt-filesize');
        this.encryptFiletype = document.getElementById('encrypt-filetype');
        this.encryptPassword = document.getElementById('encrypt-password');
        this.encryptConfirm = document.getElementById('encrypt-confirm');
        this.encryptBtn = document.getElementById('encrypt-btn');

        // Decrypt tab elements
        this.decryptUpload = document.getElementById('decrypt-upload');
        this.decryptFileInput = document.getElementById('decrypt-file-input');
        this.decryptPreview = document.getElementById('decrypt-preview');
        this.decryptFilename = document.getElementById('decrypt-filename');
        this.decryptFilesize = document.getElementById('decrypt-filesize');
        this.decryptPassword = document.getElementById('decrypt-password');
        this.decryptBtn = document.getElementById('decrypt-btn');

        // Common elements
        this.progressSection = document.getElementById('progress-section');
        this.progressFill = document.getElementById('progress-fill');
        this.progressText = document.getElementById('progress-text');
        this.resultSection = document.getElementById('result-section');
        this.resultContent = document.getElementById('result-content');
        this.downloadBtn = document.getElementById('download-btn');

        // Password toggle buttons
        this.passwordToggles = document.querySelectorAll('.toggle-password');
    }

    /**
     * Bind event listeners to elements
     */
    bindEvents() {
        // Tab switching
        this.tabButtons.forEach(button => {
            button.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Encrypt tab events
        this.encryptUpload.addEventListener('click', () => this.encryptFileInput.click());
        this.encryptFileInput.addEventListener('change', (e) => this.handleEncryptFile(e.target.files[0]));
        this.encryptPassword.addEventListener('input', () => this.validateEncryptForm());
        this.encryptConfirm.addEventListener('input', () => this.validateEncryptForm());
        this.encryptBtn.addEventListener('click', () => this.encryptFile());

        // Decrypt tab events
        this.decryptUpload.addEventListener('click', () => this.decryptFileInput.click());
        this.decryptFileInput.addEventListener('change', (e) => this.handleDecryptFile(e.target.files[0]));
        this.decryptPassword.addEventListener('input', () => this.validateDecryptForm());
        this.decryptBtn.addEventListener('click', () => this.decryptFile());

        // Password visibility toggles
        this.passwordToggles.forEach(toggle => {
            toggle.addEventListener('click', (e) => this.togglePasswordVisibility(e.target));
        });

        // Download button
        this.downloadBtn.addEventListener('click', () => this.downloadResult());

        // Drag and drop
        this.setupDragAndDrop();
    }

    /**
     * Setup drag and drop functionality for all file types
     */
    setupDragAndDrop() {
        const uploadAreas = [this.encryptUpload, this.decryptUpload];
        
        uploadAreas.forEach(area => {
            area.addEventListener('dragover', (e) => {
                e.preventDefault();
                area.classList.add('dragover');
            });

            area.addEventListener('dragleave', () => {
                area.classList.remove('dragover');
            });

            area.addEventListener('drop', (e) => {
                e.preventDefault();
                area.classList.remove('dragover');
                const file = e.dataTransfer.files[0];
                if (file) {
                    if (area === this.encryptUpload) {
                        this.handleEncryptFile(file);
                    } else {
                        this.handleDecryptFile(file);
                    }
                }
            });
        });
    }

    /**
     * Handle file selection for encryption (now supports all file types)
     */
    handleEncryptFile(file) {
        if (!file) {
            this.showError('Please select a valid file');
            return;
        }

        this.currentFile = file;
        this.currentOperation = 'encrypt';

        // Display file info
        this.encryptFilename.textContent = file.name;
        this.encryptFilesize.textContent = this.formatFileSize(file.size);
        this.encryptFiletype.textContent = file.type || 'Unknown';

        // Show preview if it's an image
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                this.encryptPreviewImg.src = e.target.result;
                this.encryptPreviewImg.style.display = 'block';
            };
            reader.readAsDataURL(file);
        } else {
            // Show file icon for non-image files
            this.encryptPreviewImg.style.display = 'none';
        }

        this.encryptPreview.style.display = 'block';
        this.validateEncryptForm();
    }

    /**
     * Handle file selection for decryption
     */
    handleDecryptFile(file) {
        if (!file || !file.name.endsWith('.enc')) {
            this.showError('Please select a valid encrypted file (.enc)');
            return;
        }

        this.currentFile = file;
        this.currentOperation = 'decrypt';

        // Display file info
        this.decryptFilename.textContent = file.name;
        this.decryptFilesize.textContent = this.formatFileSize(file.size);

        this.decryptPreview.style.display = 'block';
        this.validateDecryptForm();
    }

    /**
     * Validate encrypt form
     */
    validateEncryptForm() {
        const password = this.encryptPassword.value;
        const confirm = this.encryptConfirm.value;
        const isValid = password.length >= 8 && password === confirm && this.currentFile;
        this.encryptBtn.disabled = !isValid;
    }

    /**
     * Validate decrypt form
     */
    validateDecryptForm() {
        const password = this.decryptPassword.value;
        const isValid = password.length >= 8 && this.currentFile;
        this.decryptBtn.disabled = !isValid;
    }

    /**
     * Switch between encrypt and decrypt tabs
     */
    switchTab(tabName) {
        // Update tab buttons
        this.tabButtons.forEach(button => {
            button.classList.toggle('active', button.dataset.tab === tabName);
        });

        // Update tab content
        this.tabContents.forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });

        // Reset forms
        this.resetForms();
    }

    /**
     * Toggle password visibility
     */
    togglePasswordVisibility(button) {
        const targetId = button.dataset.target;
        const input = document.getElementById(targetId);
        const icon = button.querySelector('i');

        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'fas fa-eye-slash';
        } else {
            input.type = 'password';
            icon.className = 'fas fa-eye';
        }
    }

    /**
     * Encrypt the selected file with compression
     */
    async encryptFile() {
        if (!this.currentFile || !this.encryptPassword.value) return;

        try {
            this.showProgress('Compressing and encrypting file...');
            const arrayBuffer = await this.currentFile.arrayBuffer();
            const encryptedBuffer = await this.crypto.encryptFile(
                arrayBuffer, 
                this.encryptPassword.value,
                this.currentFile.name
            );

            const encryptedBlob = new Blob([encryptedBuffer], { 
                type: 'application/octet-stream' 
            });
            const fileName = this.currentFile.name + '.enc';

            // Calculate compression ratio
            const originalSize = this.currentFile.size;
            const encryptedSize = encryptedBuffer.byteLength;
            const compressionRatio = ((originalSize - encryptedSize + 48) / originalSize * 100).toFixed(1); // +48 for salt+iv+metadata

            this.showResult(
                `File encrypted successfully!<br>
                <small>Compression saved: ${compressionRatio}% of original size</small>`, 
                encryptedBlob, 
                fileName
            );
        } catch (error) {
            this.showError('Encryption failed: ' + error.message);
        }
    }

    /**
     * Decrypt the selected file with decompression
     */
    async decryptFile() {
        if (!this.currentFile || !this.decryptPassword.value) return;

        try {
            this.showProgress('Decrypting and decompressing file...');
            const arrayBuffer = await this.currentFile.arrayBuffer();
            const result = await this.crypto.decryptFile(
                arrayBuffer, 
                this.decryptPassword.value
            );

            const mimeType = this.crypto.getMimeTypeFromFilename(result.filename);
            const decryptedBlob = new Blob([result.data], { type: mimeType });

            this.showResult('File decrypted successfully!', decryptedBlob, result.filename);
        } catch (error) {
            this.showError('Decryption failed: ' + error.message);
        }
    }

    /**
     * Show progress indicator
     * @param {string} message - Progress message
     */
    showProgress(message) {
        this.progressSection.style.display = 'block';
        this.progressText.textContent = message;
        this.progressFill.style.width = '0%';

        // Simulate progress
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 10;
            if (progress >= 90) {
                clearInterval(interval);
                progress = 90;
            }
            this.progressFill.style.width = progress + '%';
        }, 100);
    }

    /**
     * Hide progress indicator
     */
    hideProgress() {
        this.progressSection.style.display = 'none';
        this.progressFill.style.width = '0%';
    }

    /**
     * Show result
     * @param {string} message - Success message
     * @param {Blob} blob - Result blob
     * @param {string} filename - Download filename
     */
    showResult(message, blob, filename) {
        this.hideProgress();
        this.resultContent.innerHTML = `<div style="color: #28a745;"><i class="fas fa-check-circle"></i> ${message}</div>`;
        this.resultSection.style.display = 'block';
        this.downloadBtn.style.display = 'inline-flex';
        this.downloadBtn.dataset.blob = URL.createObjectURL(blob);
        this.downloadBtn.dataset.filename = filename;
    }

    /**
     * Show error message
     * @param {string} message - Error message
     */
    showError(message) {
        this.hideProgress();
        this.resultContent.innerHTML = `<div style="color: #dc3545;"><i class="fas fa-exclamation-circle"></i> ${message}</div>`;
        this.resultSection.style.display = 'block';
        this.downloadBtn.style.display = 'none';
    }

    /**
     * Download result
     */
    downloadResult() {
        const url = this.downloadBtn.dataset.blob;
        const filename = this.downloadBtn.dataset.filename;

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // Clean up
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    /**
     * Reset forms
     */
    resetForms() {
        this.currentFile = null;
        this.currentOperation = null;

        // Reset encrypt form
        this.encryptFileInput.value = '';
        this.encryptPassword.value = '';
        this.encryptConfirm.value = '';
        this.encryptPreview.style.display = 'none';
        this.encryptBtn.disabled = true;

        // Reset decrypt form
        this.decryptFileInput.value = '';
        this.decryptPassword.value = '';
        this.decryptPreview.style.display = 'none';
        this.decryptBtn.disabled = true;

        // Hide result
        this.resultSection.style.display = 'none';
    }

    /**
     * Format file size
     * @param {number} bytes - File size in bytes
     * @returns {string} - Formatted size
     */
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new FileEncryptionApp();
});

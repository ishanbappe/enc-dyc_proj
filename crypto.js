/**
 * Enhanced Crypto module for file encryption/decryption with compression
 * Uses Web Crypto API with AES-GCM and pako for compression
 */
class ImageCrypto {
    constructor() {
        this.algorithm = 'AES-GCM';
        this.keyLength = 256;
        this.ivLength = 12;
        this.tagLength = 128;
        
        // Load pako compression library if not already loaded
        this.loadPako();
    }

    /**
     * Load pako compression library
     */
    async loadPako() {
        if (typeof pako === 'undefined') {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pako/2.1.0/pako.min.js';
            document.head.appendChild(script);
            
            await new Promise((resolve) => {
                script.onload = resolve;
            });
        }
    }

    /**
     * Compress data using Deflate algorithm
     * @param {ArrayBuffer} data - Data to compress
     * @returns {Uint8Array} - Compressed data
     */
    compressData(data) {
        const uint8Array = new Uint8Array(data);
        return pako.deflate(uint8Array);
    }

    /**
     * Decompress data using Inflate algorithm
     * @param {Uint8Array} compressedData - Compressed data
     * @returns {Uint8Array} - Decompressed data
     */
    decompressData(compressedData) {
        return pako.inflate(compressedData);
    }

    /**
     * Derive a key from password using PBKDF2
     * @param {string} password - User password
     * @param {Uint8Array} salt - Random salt
     * @returns {Promise<CryptoKey>} - Derived encryption key
     */
    async deriveKey(password, salt) {
        const encoder = new TextEncoder();
        const keyMaterial = await window.crypto.subtle.importKey(
            'raw',
            encoder.encode(password),
            { name: 'PBKDF2' },
            false,
            ['deriveBits', 'deriveKey']
        );

        return await window.crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: salt,
                iterations: 100000,
                hash: 'SHA-256'
            },
            keyMaterial,
            { name: this.algorithm, length: this.keyLength },
            false,
            ['encrypt', 'decrypt']
        );
    }

    /**
     * Generate a random salt
     * @returns {Uint8Array} - 16-byte salt
     */
    generateSalt() {
        return window.crypto.getRandomValues(new Uint8Array(16));
    }

    /**
     * Generate a random IV
     * @returns {Uint8Array} - 12-byte IV
     */
    generateIV() {
        return window.crypto.getRandomValues(new Uint8Array(this.ivLength));
    }

    /**
     * Encrypt file data with compression
     * @param {ArrayBuffer} fileData - Raw file data
     * @param {string} password - Encryption password
     * @param {string} originalFilename - Original filename for metadata
     * @returns {Promise<ArrayBuffer>} - Encrypted data with metadata
     */
    async encryptFile(fileData, password, originalFilename = '') {
        try {
            await this.loadPako();
            
            const salt = this.generateSalt();
            const iv = this.generateIV();
            const key = await this.deriveKey(password, salt);

            // Compress the data first
            const compressedData = this.compressData(fileData);
            
            // Store original filename as metadata
            const filenameBytes = new TextEncoder().encode(originalFilename);
            const filenameLength = new Uint8Array([filenameBytes.length]);
            
            // Combine filename length + filename + compressed data
            const dataToEncrypt = new Uint8Array(
                filenameLength.length + filenameBytes.length + compressedData.length
            );
            dataToEncrypt.set(filenameLength, 0);
            dataToEncrypt.set(filenameBytes, filenameLength.length);
            dataToEncrypt.set(compressedData, filenameLength.length + filenameBytes.length);

            const encryptedData = await window.crypto.subtle.encrypt(
                {
                    name: this.algorithm,
                    iv: iv,
                    tagLength: this.tagLength
                },
                key,
                dataToEncrypt
            );

            // Combine salt + iv + encrypted data
            const result = new Uint8Array(salt.length + iv.length + encryptedData.byteLength);
            result.set(salt, 0);
            result.set(iv, salt.length);
            result.set(new Uint8Array(encryptedData), salt.length + iv.length);

            return result.buffer;
        } catch (error) {
            console.error('Encryption failed:', error);
            throw new Error('Failed to encrypt file: ' + error.message);
        }
    }

    /**
     * Decrypt file data with decompression
     * @param {ArrayBuffer} encryptedData - Encrypted data with metadata
     * @param {string} password - Decryption password
     * @returns {Promise<{data: ArrayBuffer, filename: string}>} - Decrypted file data and filename
     */
    async decryptFile(encryptedData, password) {
        try {
            await this.loadPako();
            
            const data = new Uint8Array(encryptedData);
            
            // Extract salt, IV, and encrypted content
            const salt = data.slice(0, 16);
            const iv = data.slice(16, 16 + this.ivLength);
            const encryptedContent = data.slice(16 + this.ivLength);

            const key = await this.deriveKey(password, salt);

            const decryptedData = await window.crypto.subtle.decrypt(
                {
                    name: this.algorithm,
                    iv: iv,
                    tagLength: this.tagLength
                },
                key,
                encryptedContent
            );

            const decryptedArray = new Uint8Array(decryptedData);
            
            // Extract filename
            const filenameLength = decryptedArray[0];
            const filenameBytes = decryptedArray.slice(1, 1 + filenameLength);
            const filename = new TextDecoder().decode(filenameBytes);
            
            // Extract and decompress the actual file data
            const compressedFileData = decryptedArray.slice(1 + filenameLength);
            const decompressedData = this.decompressData(compressedFileData);

            return {
                data: decompressedData.buffer,
                filename: filename
            };
        } catch (error) {
            console.error('Decryption failed:', error);
            throw new Error('Failed to decrypt file: ' + error.message);
        }
    }

    // Backward compatibility methods
    async encryptImage(imageData, password) {
        return this.encryptFile(imageData, password, 'image');
    }

    async decryptImage(encryptedData, password) {
        const result = await this.decryptFile(encryptedData, password);
        return result.data;
    }

    /**
     * Get MIME type from file extension
     * @param {string} filename - Filename with extension
     * @returns {string} - MIME type
     */
    getMimeTypeFromFilename(filename) {
        const extension = filename.toLowerCase().split('.').pop();
        const mimeMap = {
            // Images
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'gif': 'image/gif',
            'bmp': 'image/bmp',
            'webp': 'image/webp',
            'svg': 'image/svg+xml',
            
            // Documents
            'pdf': 'application/pdf',
            'doc': 'application/msword',
            'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls': 'application/vnd.ms-excel',
            'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'ppt': 'application/vnd.ms-powerpoint',
            'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            
            // Text
            'txt': 'text/plain',
            'csv': 'text/csv',
            'json': 'application/json',
            'xml': 'text/xml',
            
            // Archives
            'zip': 'application/zip',
            'rar': 'application/x-rar-compressed',
            '7z': 'application/x-7z-compressed',
            
            // Audio/Video
            'mp3': 'audio/mpeg',
            'wav': 'audio/wav',
            'mp4': 'video/mp4',
            'avi': 'video/x-msvideo',
            
            // Code
            'js': 'text/javascript',
            'html': 'text/html',
            'css': 'text/css',
            'py': 'text/x-python',
            'java': 'text/x-java',
            'cpp': 'text/x-c++src',
            'c': 'text/x-csrc'
        };
        
        return mimeMap[extension] || 'application/octet-stream';
    }
}

window.ImageCrypto = ImageCrypto;

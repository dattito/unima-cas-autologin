// Encryption utilities using Web Crypto API
// This file is loaded as a regular script (not ES6 module) for Firefox compatibility

(function(global) {
  const CRYPTO_CONFIG = {
    algorithm: 'AES-GCM',
    keyLength: 256,
    ivLength: 12, // 96 bits for GCM
    saltLength: 16
  };

  // Generate a browser-specific encryption key
  async function getDerivedKey() {
    // Use chrome.runtime.id as entropy (unique per extension installation)
    const extensionId = chrome.runtime.id;

    // Create key material from extension ID + browser fingerprint
    const keyMaterial = new TextEncoder().encode(extensionId + navigator.userAgent);

    // Import as raw key material
    const baseKey = await crypto.subtle.importKey(
      'raw',
      keyMaterial,
      { name: 'PBKDF2' },
      false,
      ['deriveBits', 'deriveKey']
    );

    // Derive a strong encryption key using PBKDF2
    const salt = new Uint8Array(CRYPTO_CONFIG.saltLength);
    // Use a deterministic salt based on extension ID (so key is reproducible)
    const saltData = new TextEncoder().encode(extensionId.padEnd(CRYPTO_CONFIG.saltLength, '0'));
    salt.set(saltData.slice(0, CRYPTO_CONFIG.saltLength));

    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      baseKey,
      { name: CRYPTO_CONFIG.algorithm, length: CRYPTO_CONFIG.keyLength },
      false,
      ['encrypt', 'decrypt']
    );
  }

  // Encrypt credentials object
  async function encryptCredentials(credentials) {
    try {
      const key = await getDerivedKey();

      // Generate random IV
      const iv = crypto.getRandomValues(new Uint8Array(CRYPTO_CONFIG.ivLength));

      // Encrypt
      const encodedData = new TextEncoder().encode(JSON.stringify(credentials));
      const encrypted = await crypto.subtle.encrypt(
        { name: CRYPTO_CONFIG.algorithm, iv: iv },
        key,
        encodedData
      );

      // Combine IV + encrypted data for storage
      const combined = new Uint8Array(iv.length + encrypted.byteLength);
      combined.set(iv, 0);
      combined.set(new Uint8Array(encrypted), iv.length);

      // Convert to base64 for storage
      return arrayBufferToBase64(combined);

    } catch (error) {
      console.error('[Crypto] Encryption failed:', error);
      throw new Error('Failed to encrypt credentials');
    }
  }

  // Decrypt credentials
  async function decryptCredentials(encryptedData) {
    try {
      const key = await getDerivedKey();

      // Decode from base64
      const combined = base64ToArrayBuffer(encryptedData);

      // Extract IV and encrypted data
      const iv = combined.slice(0, CRYPTO_CONFIG.ivLength);
      const encrypted = combined.slice(CRYPTO_CONFIG.ivLength);

      // Decrypt
      const decrypted = await crypto.subtle.decrypt(
        { name: CRYPTO_CONFIG.algorithm, iv: iv },
        key,
        encrypted
      );

      // Decode and parse JSON
      const decoded = new TextDecoder().decode(decrypted);
      return JSON.parse(decoded);

    } catch (error) {
      console.error('[Crypto] Decryption failed:', error);
      throw new Error('Failed to decrypt credentials');
    }
  }

  // Utility: ArrayBuffer to Base64
  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  // Utility: Base64 to ArrayBuffer
  function base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // Export to global scope
  global.encryptCredentials = encryptCredentials;
  global.decryptCredentials = decryptCredentials;

})(window);

import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

/**
 * Service for encrypting/decrypting sensitive data in storage
 * Uses AES-GCM encryption via Web Crypto API
 * Uses Capacitor Preferences for native apps, localStorage as fallback
 */
@Injectable({
  providedIn: 'root'
})
export class EncryptionService {
  private readonly ALGORITHM = 'AES-GCM';
  private readonly KEY_LENGTH = 256;
  private encryptionKey: CryptoKey | null = null;

  constructor() {
    this.initializeKey();
  }

  /**
   * Get item from storage (Capacitor Preferences or localStorage)
   */
  private async getStorageItem(key: string): Promise<string | null> {
    try {
      const { value } = await Preferences.get({ key });
      return value;
    } catch {
      // Fallback to localStorage for web
      return localStorage.getItem(key);
    }
  }

  /**
   * Set item in storage (Capacitor Preferences or localStorage)
   */
  private async setStorageItem(key: string, value: string): Promise<void> {
    try {
      await Preferences.set({ key, value });
    } catch {
      // Fallback to localStorage for web
      localStorage.setItem(key, value);
    }
  }

  /**
   * Initialize encryption key from storage or generate new one
   */
  private async initializeKey(): Promise<void> {
    try {
      // Try to get key from storage
      let keyMaterial = await this.getStorageItem('_enc_key');
      
      if (!keyMaterial) {
        // Generate new key if none exists
        const key = await crypto.subtle.generateKey(
          {
            name: this.ALGORITHM,
            length: this.KEY_LENGTH,
          },
          true,
          ['encrypt', 'decrypt']
        );
        
        // Export and store the key
        const exported = await crypto.subtle.exportKey('jwk', key);
        keyMaterial = JSON.stringify(exported);
        await this.setStorageItem('_enc_key', keyMaterial);
        this.encryptionKey = key;
      } else {
        // Import existing key
        const keyData = JSON.parse(keyMaterial);
        this.encryptionKey = await crypto.subtle.importKey(
          'jwk',
          keyData,
          {
            name: this.ALGORITHM,
            length: this.KEY_LENGTH,
          },
          true,
          ['encrypt', 'decrypt']
        );
      }
    } catch (error) {
      console.error('Failed to initialize encryption key:', error);
    }
  }

  /**
   * Encrypt data using AES-GCM
   */
  async encrypt(data: string): Promise<string | null> {
    try {
      if (!this.encryptionKey) {
        await this.initializeKey();
      }

      if (!this.encryptionKey) {
        console.error('Encryption key not available');
        return null;
      }

      // Generate random IV
      const iv = crypto.getRandomValues(new Uint8Array(12));
      
      // Encrypt the data
      const encodedData = new TextEncoder().encode(data);
      const encryptedData = await crypto.subtle.encrypt(
        {
          name: this.ALGORITHM,
          iv: iv,
        },
        this.encryptionKey,
        encodedData
      );

      // Combine IV and encrypted data
      const combined = new Uint8Array(iv.length + encryptedData.byteLength);
      combined.set(iv, 0);
      combined.set(new Uint8Array(encryptedData), iv.length);

      // Convert to base64
      return btoa(String.fromCharCode(...combined));
    } catch (error) {
      console.error('Encryption failed:', error);
      return null;
    }
  }

  /**
   * Decrypt data using AES-GCM
   */
  async decrypt(encryptedData: string): Promise<string | null> {
    try {
      if (!this.encryptionKey) {
        await this.initializeKey();
      }

      if (!this.encryptionKey) {
        console.error('Encryption key not available');
        return null;
      }

      // Convert from base64
      const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
      
      // Extract IV and encrypted data
      const iv = combined.slice(0, 12);
      const data = combined.slice(12);

      // Decrypt the data
      const decryptedData = await crypto.subtle.decrypt(
        {
          name: this.ALGORITHM,
          iv: iv,
        },
        this.encryptionKey,
        data
      );

      // Convert to string
      return new TextDecoder().decode(decryptedData);
    } catch (error) {
      console.error('Decryption failed:', error);
      return null;
    }
  }

  /**
   * Securely store data in storage with encryption
   */
  async setSecureItem(key: string, value: string): Promise<void> {
    const encrypted = await this.encrypt(value);
    if (encrypted) {
      await this.setStorageItem(`_sec_${key}`, encrypted);
    }
  }

  /**
   * Retrieve and decrypt data from storage
   */
  async getSecureItem(key: string): Promise<string | null> {
    const encrypted = await this.getStorageItem(`_sec_${key}`);
    if (!encrypted) {
      return null;
    }
    return await this.decrypt(encrypted);
  }

  /**
   * Remove secure item from storage
   */
  async removeSecureItem(key: string): Promise<void> {
    try {
      await Preferences.remove({ key: `_sec_${key}` });
    } catch {
      localStorage.removeItem(`_sec_${key}`);
    }
  }

  /**
   * Clear all secure items (items with _sec_ prefix)
   */
  async clearSecureItems(): Promise<void> {
    try {
      const { keys } = await Preferences.keys();
      const secureKeys = keys.filter((k: string) => k.startsWith('_sec_'));
      for (const key of secureKeys) {
        await Preferences.remove({ key });
      }
    } catch {
      // Fallback for web: clear localStorage items with _sec_ prefix
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('_sec_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
    }
  }
}

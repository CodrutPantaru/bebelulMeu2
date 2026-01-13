import { Injectable, inject } from '@angular/core';
import { EncryptionService } from '../core/encryption.service';

/**
 * Secure Storage Service - wrapper around localStorage with encryption
 * Use this for storing sensitive data like medical information
 */
@Injectable({
  providedIn: 'root'
})
export class SecureStorageService {
  private encryption = inject(EncryptionService);
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
  }

  /**
   * Store data securely with encryption
   */
  async setItem(key: string, value: any): Promise<void> {
    await this.init();
    const jsonValue = JSON.stringify(value);
    await this.encryption.setSecureItem(key, jsonValue);
  }

  /**
   * Retrieve and decrypt data
   */
  async getItem<T>(key: string): Promise<T | null> {
    await this.init();
    const decrypted = await this.encryption.getSecureItem(key);
    if (!decrypted) return null;
    try {
      return JSON.parse(decrypted) as T;
    } catch {
      return null;
    }
  }

  /**
   * Remove item
   */
  async removeItem(key: string): Promise<void> {
    await this.encryption.removeSecureItem(key);
  }

  /**
   * Clear all secure items
   */
  async clearAll(): Promise<void> {
    await this.encryption.clearSecureItems();
  }

  /**
   * Check if item exists
   */
  async hasItem(key: string): Promise<boolean> {
    const item = await this.getItem(key);
    return item !== null;
  }
}

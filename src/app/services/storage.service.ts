import { Injectable, signal } from '@angular/core';

export interface BabyProfile {
  name: string;
  birthDate: string;
}

@Injectable({ providedIn: 'root' })
export class StorageService {
  // Folosim un signal pentru a monitoriza dacă avem un profil setat
  babyProfile = signal<BabyProfile | null>(
    JSON.parse(localStorage.getItem('baby_profile') || 'null')
  );

  saveProfile(profile: BabyProfile) {
    localStorage.setItem('baby_profile', JSON.stringify(profile));
    this.babyProfile.set(profile);
  }

  hasProfile(): boolean {
    return this.babyProfile() !== null;
  }
}
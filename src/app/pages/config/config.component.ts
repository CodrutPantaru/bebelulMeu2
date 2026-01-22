import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { StorageService } from '../../services/storage.service';
import { MeasurementUnitsService } from '../../services/measurement-units.service';
import { Header } from '../../components/header/header';

import { PageFooterComponent } from '../../components/page-footer/page-footer.component';
import { SelectOnFocusDirective } from '../../directives/select-on-focus.directive';
import { NumberInputDirective } from '../../directives/number-input.directive';

@Component({
  selector: 'app-config',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, Header, PageFooterComponent, SelectOnFocusDirective, TranslateModule],
  templateUrl: './config.component.html',
  styleUrls: ['./config.component.css']
})
export class ConfigComponent {
  private router = inject(Router);
  private storage = inject(StorageService);
  private document = inject(DOCUMENT);
  private unitsService = inject(MeasurementUnitsService);

  // Notifications (centralized)
  breastfeedingNotificationInterval = signal(30);
  medicationNotificationMinutesBefore = signal(5);
  medicationNotificationsEnabled = signal(true);

  // Measurement units
  weightUnit = signal<'g' | 'lb'>(this.unitsService.getUnit('weight') as 'g' | 'lb');
  heightUnit = signal<'cm' | 'in'>(this.unitsService.getUnit('height') as 'cm' | 'in');
  headCircumferenceUnit = signal<'cm' | 'in'>(this.unitsService.getUnit('headCircumference') as 'cm' | 'in');

  // Breastfeeding flow preferences
  leftBreastFlowRate = signal(22); // ml/min for first 10 minutes
  rightBreastFlowRate = signal(22); // ml/min for first 10 minutes
  breastfeedingVolumeMode = signal<'time' | 'age' | 'blend' | 'custom'>('blend');
  customBreastfeedingVolume = signal(120);

  notificationPermissionGranted = computed(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  get isDarkMode(): boolean {
    return (this.document as Document).documentElement.classList.contains('dark');
  }

  constructor() {
    // Clear active child when entering config
    this.storage.setActiveChild(null);

    // Load saved preferences
    const savedBreastfeeding = localStorage.getItem('breastfeedingNotificationInterval');
    if (savedBreastfeeding) {
      this.breastfeedingNotificationInterval.set(parseInt(savedBreastfeeding, 10));
    }

    const savedMinutes = localStorage.getItem('medicationNotificationMinutesBefore');
    if (savedMinutes) {
      this.medicationNotificationMinutesBefore.set(parseInt(savedMinutes, 10));
    }

    const savedEnabled = localStorage.getItem('medicationNotificationsEnabled');
    if (savedEnabled !== null) {
      this.medicationNotificationsEnabled.set(savedEnabled === 'true');
    }

    // Load breastfeeding preferences
    const savedLeftFlow = localStorage.getItem('leftBreastFlowRate');
    if (savedLeftFlow) {
      this.leftBreastFlowRate.set(parseInt(savedLeftFlow, 10));
    }

    const savedRightFlow = localStorage.getItem('rightBreastFlowRate');
    if (savedRightFlow) {
      this.rightBreastFlowRate.set(parseInt(savedRightFlow, 10));
    }

    const savedVolumeMode = localStorage.getItem('breastfeedingVolumeMode');
    if (savedVolumeMode && ['time','age','blend','custom'].includes(savedVolumeMode)) {
      this.breastfeedingVolumeMode.set(savedVolumeMode as 'time'|'age'|'blend'|'custom');
    }

    const savedCustomVol = localStorage.getItem('customBreastfeedingVolume');
    if (savedCustomVol) {
      const v = parseInt(savedCustomVol, 10);
      if (!isNaN(v) && v > 0) this.customBreastfeedingVolume.set(v);
    }

    // Load unit preferences
    this.weightUnit.set(this.unitsService.getUnit('weight') as 'g' | 'lb');
    this.heightUnit.set(this.unitsService.getUnit('height') as 'cm' | 'in');
    this.headCircumferenceUnit.set(this.unitsService.getUnit('headCircumference') as 'cm' | 'in');
  }

  updateBreastfeedingNotificationInterval(minutes: number) {
    this.breastfeedingNotificationInterval.set(minutes);
    localStorage.setItem('breastfeedingNotificationInterval', minutes.toString());
  }

  setMedicationNotificationBefore(minutes: number) {
    this.medicationNotificationMinutesBefore.set(minutes);
    localStorage.setItem('medicationNotificationMinutesBefore', minutes.toString());
  }

  toggleMedicationNotifications() {
    const newValue = !this.medicationNotificationsEnabled();
    this.medicationNotificationsEnabled.set(newValue);
    localStorage.setItem('medicationNotificationsEnabled', newValue.toString());
  }

  requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }

  updateLeftBreastFlowRate(rate: number) {
    this.leftBreastFlowRate.set(rate);
    localStorage.setItem('leftBreastFlowRate', rate.toString());
  }

  updateRightBreastFlowRate(rate: number) {
    this.rightBreastFlowRate.set(rate);
    localStorage.setItem('rightBreastFlowRate', rate.toString());
  }

  updateBreastfeedingVolumeMode(mode: 'time' | 'age' | 'blend' | 'custom') {
    this.breastfeedingVolumeMode.set(mode);
    localStorage.setItem('breastfeedingVolumeMode', mode);
  }

  updateCustomBreastfeedingVolume(vol: number) {
    const v = Math.max(10, Math.min(300, Math.round(vol || this.customBreastfeedingVolume())));
    this.customBreastfeedingVolume.set(v);
    localStorage.setItem('customBreastfeedingVolume', String(v));
  }

  setWeightUnit(unit: 'g' | 'lb'): void {
    this.unitsService.setUnit('weight', unit);
    this.weightUnit.set(unit);
  }

  setHeightUnit(unit: 'cm' | 'in'): void {
    this.unitsService.setUnit('height', unit);
    this.heightUnit.set(unit);
  }

  setHeadCircumferenceUnit(unit: 'cm' | 'in'): void {
    this.unitsService.setUnit('headCircumference', unit);
    this.headCircumferenceUnit.set(unit);
  }

  resetUnitsToDefaults(): void {
    this.unitsService.resetToDefaults();
    this.weightUnit.set('g');
    this.heightUnit.set('cm');
    this.headCircumferenceUnit.set('cm');
  }

  goBack(): void {
    this.router.navigate(['/'], { replaceUrl: true });
  }
}

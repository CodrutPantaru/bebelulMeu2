import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ModalService } from '../../services/modal.service';
import { ModalLayoutComponent } from '../shared/modal-layout/modal-layout.component';

@Component({
  selector: 'app-free-trial-welcome',
  standalone: true,
  imports: [CommonModule, RouterModule, ModalLayoutComponent],
  template: `
    <app-modal-layout
      *ngIf="modal.modalState().freeTrialWelcome"
      [title]="'🎉 Bun venit!'"
      [icon]="'💝'"
      [theme]="'blue'"
      [closeLabel]="'Închide'"
      [saveLabel]="'Mulțumesc!'"
      [showFooter]="true"
      [maxWidth]="'max-w-md'"
      (close)="closeFreeTrialWelcome()"
      (save)="closeFreeTrialWelcome()">
      <div content class="space-y-4">
        <div class="rounded-2xl bg-blue-50 border border-blue-200 p-4">
          <p class="text-sm leading-relaxed text-slate-700">
            Îți mulțumim că ai ales <span class="font-bold text-blue-900">Bebelul Meu</span>! 
          </p>
        </div>

        <div class="space-y-3">
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg font-bold">✓</div>
            <div class="flex-1">
              <p class="text-sm font-semibold text-slate-900">10 zile gratuit</p>
              <p class="text-xs text-slate-600 mt-0.5">Fără a fi nevoie să adaugi cardul tău.</p>
            </div>
          </div>
          
          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg font-bold">✓</div>
            <div class="flex-1">
              <p class="text-sm font-semibold text-slate-900">Acces complet</p>
              <p class="text-xs text-slate-600 mt-0.5">Toate funcționalitățile, nerestricționate.</p>
            </div>
          </div>

          <div class="flex items-start gap-3">
            <div class="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-lg font-bold">✓</div>
            <div class="flex-1">
              <p class="text-sm font-semibold text-slate-900">Anulare oricând</p>
              <p class="text-xs text-slate-600 mt-0.5">Chiar dacă persoană de sprijin nu-ți adaugă cardul.</p>
            </div>
          </div>
        </div>

        <div class="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <p class="text-xs text-slate-600 leading-relaxed">
            După expirarea perioadei de probă, vei putea continua cu un plan gratuit limitat sau te poți abona pentru acces nerestricționat.
          </p>
        </div>
      </div>
    </app-modal-layout>
  `
})
export class FreeTrialWelcomeComponent implements OnInit {
  modal = inject(ModalService);

  ngOnInit() {
    // Check if user has already seen the welcome modal
    const hasSeenWelcome = localStorage.getItem('hasSeenFreeTrialWelcome');
    if (!hasSeenWelcome) {
      // Show the modal for the first time
      this.modal.openFreeTrialWelcome();
    }
  }

  closeFreeTrialWelcome() {
    // Mark that user has seen the welcome modal
    localStorage.setItem('hasSeenFreeTrialWelcome', 'true');
    this.modal.closeFreeTrialWelcome();
  }
}

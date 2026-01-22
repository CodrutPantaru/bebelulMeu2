import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlatformConfigService } from '../../../services/platform-config.service';

export type SeoContentType = 'diapers' | 'medications' | 'formula' | 'feeding' | 'sleep' | 'measurements';

@Component({
  selector: 'app-seo-content',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="shouldShow" class="mt-6 px-4 py-5 bg-slate-50/50 rounded-2xl border border-slate-200">
      <div class="max-w-2xl mx-auto text-slate-500 text-xs leading-relaxed space-y-2">
        <ng-container [ngSwitch]="contentType">
          <!-- Diapers Content -->
          <ng-container *ngSwitchCase="'diapers'">
            <p class="font-semibold">De ce este important să urmărești schimbările de scutece?</p>
            <p>
              Monitorizarea scutecelor este esențială pentru evaluarea stării de hidratare și sănătate a bebelușului. Un nou-născut sănătos ar trebui să aibă între 6-8 scutece ude pe zi după prima săptămână de viață, ceea ce indică o hidratare adecvată.
            </p>
            <p>
              Culoarea și consistența scaunului oferă informații valoroase despre digestie și alimentație. Scutecele curate (uscate) pot semnala deshidratare sau probleme de alimentație care necesită atenție medicală imediată.
            </p>
          </ng-container>

          <!-- Medications Content -->
          <ng-container *ngSwitchCase="'medications'">
            <p class="font-semibold">Cabinet medical digital pentru bebelușul tău</p>
            <p>
              Gestionarea medicamentelor pentru copii necesită precizie și organizare. Mio Bebe te ajută să ții evidența dozelor de Vitamina D (obligatorie pentru sugari), antipiretice, probiotice și alte tratamente prescrise de medicul pediatru.
            </p>
            <p>
              Notificările automate te asigură că nu uiți niciodată administrarea medicamentelor la orele stabilite, iar istoricul complet îți permite să comunici eficient cu medicul despre evoluția tratamentului.
            </p>
          </ng-container>

          <!-- Formula Content -->
          <ng-container *ngSwitchCase="'formula'">
            <p class="font-semibold">Gestionarea eficientă a laptelui praf</p>
            <p>
              Evidența precisă a consumului de lapte praf te ajută să anticipezi când trebuie să cumperi un nou pachet și să optimizezi bugetul lunar. Mio Bebe calculează automat consumul zilnic mediu și estimează durata unui pachet în funcție de rețeta bebelușului.
            </p>
            <p>
              Monitorizarea stocului previne situațiile în care rămâi fără lapte praf în momente nepotrivite, oferindu-ți siguranța că bebelușul tău va avea întotdeauna alimentația necesară.
            </p>
          </ng-container>

          <!-- Feeding Content -->
          <ng-container *ngSwitchCase="'feeding'">
            <p class="font-semibold">Monitorizarea hranei și alăptării</p>
            <p>
              Urmărirea meselor (alăptare sau biberon) este fundamentală în primele luni de viață. Organizația Mondială a Sănătății (OMS) recomandă alăptarea exclusivă până la 6 luni și continuarea acesteia până la 2 ani sau mai mult.
            </p>
            <p>
              Evidența precisă a intervalelor dintre mese și a duratei alăptării la fiecare sân te ajută să identifici un pattern sănătos și să detectezi eventualele probleme de alimentație din timp.
            </p>
          </ng-container>

          <!-- Sleep Content -->
          <ng-container *ngSwitchCase="'sleep'">
            <p class="font-semibold">Importanța somnului pentru dezvoltare</p>
            <p>
              Somnul de calitate este esențial pentru dezvoltarea cognitivă, fizică și emoțională a bebelușului. Un nou-născut doarme între 14-17 ore pe zi, iar stabilirea unei rutine sănătoase de somn este crucială pentru bunăstarea întregii familii.
            </p>
            <p>
              Monitorizarea ciclurilor de somn te ajută să identifici pattern-uri, să înțelegi nevoile bebelușului și să creezi un program zilnic care promovează un somn odihnitor atât pentru copil, cât și pentru părinți.
            </p>
          </ng-container>

          <!-- Measurements Content -->
          <ng-container *ngSwitchCase="'measurements'">
            <p class="font-semibold">Urmărirea creșterii și dezvoltării</p>
            <p>
              Monitorizarea regulată a greutății, înălțimii și circumferinței capului este fundamentală pentru evaluarea dezvoltării sănătoase a bebelușului. Graficele de creștere standardizate (conform OMS) permit identificarea rapidă a eventualelor abateri de la curba normală.
            </p>
            <p>
              Măsurătorile periodice, înregistrate sistematic, oferă medicului pediatru o imagine completă asupra evoluției copilului și facilitează depistarea precoce a problemelor de nutriție sau creștere.
            </p>
          </ng-container>
        </ng-container>
      </div>
    </div>
  `,
  styles: []
})
export class SeoContentComponent {
  @Input() contentType: SeoContentType = 'diapers';
  @Input() show: boolean = false;
  
  private platformConfig = inject(PlatformConfigService);

  get shouldShow(): boolean {
    return this.show && this.platformConfig.isAdSupportedPlatform;
  }
}

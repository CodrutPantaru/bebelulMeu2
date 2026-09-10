import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ConsentService } from '../../services/consent.service';

@Component({
  selector: 'app-privacy-consent',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  templateUrl: './privacy-consent.component.html',
  styleUrl: './privacy-consent.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyConsentComponent {
  protected readonly consent = inject(ConsentService);
}

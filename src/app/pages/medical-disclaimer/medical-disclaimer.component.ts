import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Header } from '../../components/header/header';
import { PageFooterComponent } from '../../components/page-footer/page-footer.component';

@Component({
  selector: 'app-medical-disclaimer',
  standalone: true,
  imports: [CommonModule, RouterModule, Header, PageFooterComponent],
  templateUrl: './medical-disclaimer.component.html',
  styleUrls: ['./medical-disclaimer.component.css']
})
export class MedicalDisclaimerComponent {}

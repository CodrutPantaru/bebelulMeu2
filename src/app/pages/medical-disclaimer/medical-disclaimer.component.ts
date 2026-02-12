import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-medical-disclaimer',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './medical-disclaimer.component.html',
  styleUrls: ['./medical-disclaimer.component.css']
})
export class MedicalDisclaimerComponent {}

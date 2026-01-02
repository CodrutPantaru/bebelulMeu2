import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  password = '';
  mode: 'login' | 'register' = 'login';
  error = '';
  loading = false;

  async submit() {
    this.error = '';
    this.loading = true;
    try {
      if (this.mode === 'login') {
        await this.auth.signIn(this.email, this.password);
      } else {
        await this.auth.signUp(this.email, this.password);
      }
      const redirectTo = this.route.snapshot.queryParamMap.get('redirectTo') || '/';
      this.router.navigateByUrl(redirectTo);
    } catch (e: any) {
      this.error = e?.message || 'A apărut o eroare';
    } finally {
      this.loading = false;
    }
  }

  toggleMode() {
    this.mode = this.mode === 'login' ? 'register' : 'login';
    this.error = '';
  }
}

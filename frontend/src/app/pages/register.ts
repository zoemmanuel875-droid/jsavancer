import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="register-container">
      <div class="register-left">
        <div class="register-brand">
          <h1>Gestion des Absences & Congés</h1>
          <p>Plateforme de gestion du personnel</p>
        </div>
        <div class="register-features">
          <div class="feature-item">
            <span class="fi-icon">&#x2705;</span>
            <span>Gestion simplifiée des congés</span>
          </div>
          <div class="feature-item">
            <span class="fi-icon">&#x2705;</span>
            <span>Suivi des absences en temps réel</span>
          </div>
          <div class="feature-item">
            <span class="fi-icon">&#x2705;</span>
            <span>Tableau de bord interactif</span>
          </div>
        </div>
      </div>

      <div class="register-right">
        <div class="register-form-container">
          <div class="form-header">
            <div class="form-logo">CFT</div>
            <h2>Inscription désactivée</h2>
            <p>L'inscription publique est désactivée</p>
          </div>

          <div class="alert alert-warning" style="padding: 20px; text-align: center; border-radius: 8px;">
            <p style="font-size: 1.1rem; margin-bottom: 10px;">Contactez votre administrateur</p>
            <p>Les inscriptions en ligne sont désactivées. Veuillez contacter votre administrateur pour créer un compte.</p>
          </div>

          <p class="login-link" style="text-align: center; margin-top: 1.5rem;">
            <a routerLink="/login" style="color: #1a1a2e; font-weight: 600;">Retour à la connexion</a>
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .register-container { display: flex; min-height: 100vh; }
    .register-left { flex: 1; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); color: white; display: flex; flex-direction: column; justify-content: center; padding: 4rem; }
    .register-brand h1 { font-size: 2.2rem; font-weight: 700; color: white; margin-bottom: 0.5rem; }
    .register-brand p { font-size: 1.1rem; opacity: 0.8; }
    .register-features { margin-top: 3rem; display: flex; flex-direction: column; gap: 1rem; }
    .feature-item { display: flex; align-items: center; gap: 12px; font-size: 1rem; }
    .fi-icon { font-size: 1.2rem; }
    .register-right { flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem; background: #f8f9fa; }
    .register-form-container { width: 100%; max-width: 480px; animation: slideUp 0.5s ease; }
    .form-header { text-align: center; margin-bottom: 2rem; }
    .form-logo { width: 64px; height: 64px; background: linear-gradient(135deg, #1a1a2e, #0f3460); border-radius: 16px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 1.25rem; margin: 0 auto 1rem; letter-spacing: 1px; }
    .form-header h2 { font-size: 1.75rem; color: #1a1a2e; margin-bottom: 0.5rem; }
    .form-header p { color: #6c757d; }
    .alert-warning { background: #fff3cd; color: #856404; border: 1px solid #ffeeba; }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    @media (max-width: 768px) { .register-left { display: none; } .register-right { padding: 1rem; } }
  `]
})
export class RegisterComponent {
  constructor(private router: Router) {}
}

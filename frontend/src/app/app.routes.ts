import { Routes } from '@angular/router';
import { AuthGuard } from './services/auth-guard.service';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register').then(m => m.RegisterComponent)
  },
  {
    path: '',
    canActivate: [AuthGuard],
    loadComponent: () => import('./layouts/dashboard-layout/dashboard-layout.component').then(m => m.DashboardLayoutComponent),
    children: [
      { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard').then(m => m.DashboardComponent) },
      {
        path: 'employes',
        canActivate: [AuthGuard],
        data: { role: 'admin' },
        loadComponent: () => import('./pages/employes').then(m => m.EmployesComponent)
      },
      {
        path: 'departements',
        canActivate: [AuthGuard],
        data: { role: 'admin' },
        loadComponent: () => import('./pages/departements').then(m => m.DepartementsComponent)
      },
      {
        path: 'types-conge',
        canActivate: [AuthGuard],
        data: { role: 'admin' },
        loadComponent: () => import('./pages/types-conge').then(m => m.TypesCongeComponent)
      },
      { path: 'conges', loadComponent: () => import('./pages/conges').then(m => m.CongesComponent) },
      { path: 'absences', loadComponent: () => import('./pages/absences').then(m => m.AbsencesComponent) },
      {
        path: 'utilisateurs',
        canActivate: [AuthGuard],
        data: { role: 'admin' },
        loadComponent: () => import('./pages/utilisateurs').then(m => m.UtilisateursComponent)
      },
      {
        path: 'rapports',
        canActivate: [AuthGuard],
        data: { role: 'admin' },
        loadComponent: () => import('./pages/rapports').then(m => m.RapportsComponent)
      },
      { path: 'profil', loadComponent: () => import('./pages/profil').then(m => m.ProfilComponent) }
    ]
  },
  { path: '**', redirectTo: '/login' }
];
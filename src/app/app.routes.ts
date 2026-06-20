import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/config-driven-form/config-driven-form.component')
        .then((m) => m.ConfigDrivenFormComponent),
  },
  {
    path: 'grid',
    loadComponent: () =>
      import('./features/data-grid/data-grid.component')
        .then((m) => m.DataGridComponent),
  },
  {
    path: 'hybrid',
    loadComponent: () =>
      import('./features/hybrid-form/hybrid-form.component')
        .then((m) => m.HybridFormComponent),
  },
  { path: '**', redirectTo: '' },
];

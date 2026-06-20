import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-container">
      <nav class="nav-bar">
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Form Demo</a>
        <a routerLink="/grid" routerLinkActive="active">Grid Demo</a>
        <a routerLink="/hybrid" routerLinkActive="active">Hybrid Form</a>
      </nav>
      <router-outlet />
    </div>
  `,
  styles: [`
    .nav-bar {
      display: flex;
      gap: 8px;
      margin-bottom: 24px;
      padding: 12px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .nav-bar a {
      padding: 8px 16px;
      text-decoration: none;
      border-radius: 8px;
      font-size: 0.9rem;
      font-weight: 500;
      color: #64748b;
      transition: background 0.2s, color 0.2s;
    }
    .nav-bar a:hover { background: #f1f5f9; color: #334155; }
    .nav-bar a.active { background: #eef2ff; color: #4f46e5; }
  `],
})
export class AppComponent {}

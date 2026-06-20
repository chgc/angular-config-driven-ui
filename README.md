# Angular Config-Driven UI Demo

A production-grade **config-driven UI** built with **Angular 22** — layout, forms, and data grids are defined entirely by a JSON configuration file.

## ✨ Features

- ⚙️ **JSON-driven display configuration** — UI sections (form + grid) defined in `display-config.json`
- 📋 **Dynamic form generation** — Reactive Forms built from config field definitions with validation rules
- ✅ **Form validation** — Required, email, minLength, maxLength, min, max, pattern — all driven by config
- 📊 **ag-Grid integration** — Data grid with columns, pagination, sorting, and filtering from config
- 🌐 **API integration** — Generic `ApiService` for CRUD operations; config specifies API endpoints per section
- 🚦 **Standalone components** — No NgModules; uses Angular 22 standalone APIs throughout
- ⚡ **Signals** — Reactive state management with `signal()`, `computed()`, and `linkedSignal`
- 🔀 **Lazy loading** — Feature components loaded via route-level `loadComponent()`
- 🧪 **Fully tested** — 19 unit tests covering services and dynamic forms

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the dev server (with proxy for API)
ng serve --proxy-config proxy.conf.json

# Open browser at http://localhost:4200

# Run tests
ng test
```

## 📁 Architecture

```
src/
├── app/
│   ├── core/
│   │   ├── interceptors/
│   │   │   ├── error.interceptor.ts       # HTTP error interceptor (functional)
│   │   │   └── index.ts
│   │   ├── models/
│   │   │   ├── config.model.ts            # TypeScript interfaces for the JSON config
│   │   │   └── index.ts
│   │   ├── services/
│   │   │   ├── config.service.ts          # Loads & caches the JSON config via HTTP
│   │   │   ├── config.service.spec.ts
│   │   │   ├── api.service.ts             # Generic CRUD service for backend API
│   │   │   ├── api.service.spec.ts
│   │   │   └── index.ts
│   │   ├── injection-tokens.ts            # DI tokens (API_BASE_URL)
│   │   └── index.ts                       # Barrel export
│   ├── features/
│   │   ├── config-driven-form/            # Dynamic form page (from config)
│   │   │   ├── config-driven-form.component.ts
│   │   │   ├── config-driven-form.component.html
│   │   │   └── index.ts
│   │   └── data-grid/                     # ag-Grid page (from config)
│   │       ├── data-grid.component.ts
│   │       ├── data-grid.component.html
│   │       └── index.ts
│   ├── shared/
│   │   └── dynamic-form/                  # Reusable dynamic form component
│   │       ├── dynamic-form.component.ts
│   │       ├── dynamic-form.component.html
│   │       ├── dynamic-form.component.spec.ts     # 12 tests
│   │       └── index.ts
│   ├── app.config.ts                      # Application providers + interceptors
│   ├── app.routes.ts                      # Routes with lazy loading
│   └── app.component.ts                   # Root component with nav
├── assets/
│   └── configs/
│       └── display-config.json            # 🔑 The JSON config driving the UI
├── environments/
│   ├── environment.ts                     # Production environment
│   └── environment.development.ts         # Development environment
├── proxy.conf.json                        # Dev proxy to backend API
├── karma.conf.js                          # Test runner configuration
└── main.ts                                # Bootstrap entry point
```

## 🧱 How the Config Works

The file `src/assets/configs/display-config.json` defines:

1. **Form sections** (`type: "form"`) — fields with types (`text`, `email`, `number`, `select`, `checkbox`), validation rules, and an optional `api.save` endpoint.
2. **Grid sections** (`type: "grid"`) — column definitions (field, header, width, sortable, filter, type) and grid options (pagination, page size), plus an optional `api.list` endpoint.

## 📐 Config Schema (TypeScript)

```typescript
interface DisplayConfig {
  title: string;
  sections: SectionConfig[];
}

interface SectionConfig {
  type: 'form' | 'grid';
  title: string;
  fields?: FormFieldConfig[];
  gridOptions?: GridConfig;
  api?: ApiEndpoints;
}

interface FormFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'select' | 'checkbox';
  options?: string[];
  placeholder?: string;
  validators: FieldValidators;
}
```

## 🏗️ Best Practices Implemented

| Practice | Implementation |
|----------|---------------|
| **Angular 22** | Latest major version (upgraded 19 → 20 → 21 → 22) |
| **Standalone components** | `standalone: true` on all components — zero NgModules |
| **OnPush change detection** | `ChangeDetectionStrategy.OnPush` on all components |
| **Signal inputs/outputs** | `input()`, `output()` instead of `@Input()`/`@Output()` |
| **`inject()` over constructor** | All DI uses `inject()` function |
| **`@if`/`@for`/`@switch`** | Template control flow instead of `*ngIf`/`*ngFor` |
| **Lazy loading** | `loadComponent()` in route definitions |
| **HTTP interceptors** | Functional `HttpInterceptorFn` for error handling |
| **Injection tokens** | `API_BASE_URL` token for configurable base URL |
| **Barrel exports** | `index.ts` files for clean imports |
| **`takeUntilDestroyed`** | RxJS cleanup in services |
| **TypeScript strict mode** | Full strict mode enabled |
| **TypeScript 6.0** | Latest TypeScript with `ignoreDeprecations` |
| **Reactive Forms** | For dynamic/runtime-defined forms (correct choice over schema-based Signal Forms) |
| **Unit tested** | 19 passing tests (services + dynamic form) |

## 🔧 Backend API (Optional)

This demo includes mock data for the grid view. To connect to a real backend:

1. Start your API server (e.g., Express, NestJS, .NET) on `http://localhost:3000`
2. The proxy config forwards `/api/*` requests to the backend
3. Update `display-config.json` API endpoints as needed
4. Configure `API_BASE_URL` via the injection token in production

## 📄 License

MIT

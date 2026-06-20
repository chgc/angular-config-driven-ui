# Angular Config-Driven UI Demo

A production-grade **config-driven UI** built with **Angular 22** — layout, forms, data grids, and even **validation rules** are defined entirely by external JSON configuration files and runtime-loaded JS plugins.

## ✨ Features

- ⚙️ **JSON-driven display configuration** — UI sections (form + grid) defined in `display-config.json`
- 📋 **Dynamic form generation** — Reactive Forms built from config field definitions with validation rules
- ✅ **Multi-layered validation system** — four rule types, all externalized:
  - `pattern` — regex-based field validation
  - `crossField` — dependent field validation (e.g., Admin → age ≥ 21)
  - `async` — API-backed validation (e.g., username uniqueness check)
  - `js` — **external JS plugin files** loaded at runtime via Blob URL + dynamic import
- 📊 **ag-Grid integration** — Data grid with columns, pagination, sorting, and filtering from config
- 🌐 **API integration** — Generic `ApiService` for CRUD operations; config specifies API endpoints per section
- 🚦 **Standalone components** — No NgModules; uses Angular 22 standalone APIs throughout
- ⚡ **Signals** — Reactive state management with `signal()`, `computed()`, and `effect()`
- 🔀 **Lazy loading** — Feature components loaded via route-level `loadComponent()`
- 🧪 **Fully tested** — 34 unit tests covering services, validators, rule engine, and dynamic form
- 🗂️ **Version controlled** — Git initialized with `.gitignore`

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the dev server (with proxy for API)
ng serve --proxy-config proxy.conf.json

# Open browser at http://localhost:4200

# Run tests
ng test

# Build for production
ng build
```

## 🧭 Routes

| Path | Component | Description |
|------|-----------|-------------|
| `/` | ConfigDrivenForm | Dynamic form with external JSON + JS validators |
| `/grid` | DataGrid | ag-Grid with columns from config |
| `/hybrid` | HybridForm | Three-way comparison: Reactive vs SignalFormControl vs pure Signal Forms |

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
│   │   ├── data-grid/                     # ag-Grid page (from config)
│   │   └── hybrid-form/                   # Hybrid Signal Forms comparison
│   ├── shared/
│   │   ├── dynamic-form/                  # Reusable dynamic form component
│   │   │   ├── dynamic-form.component.ts
│   │   │   ├── dynamic-form.component.html
│   │   │   ├── dynamic-form.component.spec.ts  # 12 tests
│   │   │   └── index.ts
│   │   └── validators/                    # 🔑 Externalized validator system
│   │       ├── custom-validators.ts       # Async resolver + cache
│   │       ├── custom-validators.spec.ts  # 16 tests (pattern, crossField, async, JS)
│   │       ├── rule-engine.ts             # JSON rule → ValidatorFn compiler
│   │       ├── js-validator-loader.ts     # External JS plugin loader
│   │       └── index.ts
│   ├── app.config.ts                      # Application providers + interceptors
│   ├── app.routes.ts                      # Routes with lazy loading
│   └── app.component.ts                   # Root component with nav
├── assets/
│   ├── configs/
│   │   └── display-config.json            # 🔑 The JSON config driving the UI
│   └── validators/
│       ├── rules.json                     # 🔑 Validator rule definitions (JSON)
│       └── js/
│           ├── credit-card.validator.js   # JS plugin — Luhn algorithm
│           └── password-strength.validator.js  # JS plugin — scoring
├── environments/
│   ├── environment.ts                     # Production environment
│   └── environment.development.ts         # Development environment
├── proxy.conf.json                        # Dev proxy to backend API
├── karma.conf.js                          # Test runner configuration
├── .gitignore                             # Git ignore rules
└── main.ts                                # Bootstrap entry point
```

## 🧱 Validator System — Four Rule Types

All validator rules live in `src/assets/validators/rules.json` — **zero code in the bundle**.

### 1. `pattern` — Regex (sync)

```json
{
  "phoneFormat": {
    "type": "pattern",
    "pattern": "^\\+\\d{1,3}-\\d{2,4}-\\d{3,4}-\\d{4}$",
    "errorKey": "phoneFormat",
    "message": "Phone must be in +X-XXX-XXX-XXXX format"
  }
}
```

### 2. `crossField` — Dependent fields (sync)

```json
{
  "adminAgeMinimum": {
    "type": "crossField",
    "errorKey": "adminAgeMinimum",
    "dependantField": "role",
    "dependantValue": "Admin",
    "validatedField": "age",
    "rule": { "type": "min", "value": 21 }
  }
}
```

### 3. `async` — API-backed (async)

```json
{
  "usernameAvailable": {
    "type": "async",
    "request": { "method": "GET", "url": "/api/check-username?username={value}" },
    "responseField": "available"
  }
}
```

The `{value}` placeholder is replaced with the field's current value. The API is expected to return `{ "available": true }` (truthy = valid).

### 4. `js` — External plugin file (sync/async)

```json
{
  "creditCard": {
    "type": "js",
    "src": "/assets/validators/js/credit-card.validator.js"
  }
}
```

The JS file is a stand-alone ES module:

```js
export default function() {
  return function(control) {
    // return null (valid) or { errorKey: ... } (invalid)
  };
}
```

Loaded at runtime via: **`fetch()` → Blob URL → `import(blobUrl)` → cached**

No rebuild. No redeploy. Just drop the `.js` file and add one entry to `rules.json`.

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
  formValidators?: string[];       // Cross-field validators
}

interface FormFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'select' | 'checkbox';
  options?: string[];
  placeholder?: string;
  validators: FieldValidators;
}

interface FieldValidators {
  required?: boolean;
  email?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  custom?: string[];               // References rule names from rules.json
}
```

## 🏗️ Best Practices Implemented

| Practice | Implementation |
|----------|---------------|
| **Angular 22** | Latest major version (upgraded 19 → 20 → 21 → 22) |
| **Build system** | `@angular/build:application` (Vite/esbuild, not Webpack) |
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
| **TypeScript 6.0** | Latest TypeScript with strict mode |
| **Reactive Forms** | For dynamic/runtime-defined forms |
| **External validators** | JSON rules + JS plugins, not bundled |
| **Version control** | Git with `.gitignore` |
| **Unit tested** | 34 tests (services, validators, dynamic form) |

## 🔧 Backend API (Optional)

This demo includes mock data for the grid view. To connect to a real backend:

1. Start your API server (e.g., Express, NestJS, .NET) on `http://localhost:3000`
2. The proxy config forwards `/api/*` requests to the backend
3. Update `display-config.json` API endpoints as needed
4. Configure `API_BASE_URL` via the injection token in production

---

## 🔭 Future Investigation

The following areas are worth exploring as next steps:

### 1. 🧪 `SignalFormControl` — Fix lazy-load injection issue
`@angular/forms/signals/compat` has module-level injection side-effects that prevent it from being used in lazy-loaded routes (`NG0203`). Once Angular patches this, the hybrid approach can be activated:
```typescript
group[key] = new SignalFormControl(value, (p) => {
  required(p);   // Signal Forms validation
  email(p);      // with Reactive Forms template binding
});
```
**Track:** Angular GitHub issue for subpath module eager injection.

### 2. 🔌 External validator registry (CDN or remote API)
Instead of loading `rules.json` from assets, serve it from a remote API/CDN. Different customers/deployments could have different rule sets without any app changes.

### 3. 🧩 Dynamic form sections (add/remove fields at runtime)
Let users add or remove fields dynamically based on UI actions (e.g., "Add phone number", "Remove address"). This requires the `FormGroup` to support mutable control sets.

### 4. 🌐 Multi-step / wizard forms from config
Extend `SectionConfig` with `type: 'wizard'` to render multi-step forms. Each step maps to a subset of fields. Navigation between steps is driven by config.

### 5. 📊 Dynamic chart sections
Add `type: 'chart'` to `SectionConfig` with options for chart type, data source, and axes. Integrate with a charting library (e.g., D3, Chart.js, ngx-charts).

### 6. 🎨 Theme engine from config
Add a `theme` property to `DisplayConfig` that controls CSS custom properties (colors, fonts, spacing). Switch themes at runtime without a rebuild.

### 7. 🧪 End-to-end tests
Add Cypress or Playwright tests that validate the full flow: load config → render form → fill fields → validate → submit.

### 8. 🏗️ Backend stub (Express / JSON server)
Add a small Node.js server (`tools/mock-api/`) that serves the config JSONs, handles CRUD, and responds to async validation requests. Useful for demo purposes without a real backend.

### 9. 📐 Config schema versioning & migration
Define a version field in `DisplayConfig` and write migration functions to transform older config formats to the latest schema. Allows backward-compatible config evolution.

### 10. ⚡ Deferred validation (lazy load heavy validators)
JS plugins like `credit-card.validator.js` are already lazy, but we could go further: only fetch `rules.json` when a form section becomes visible, using `@defer` or IntersectionObserver.

### 11. 🔐 Role-based field visibility from config
Add a `roles` property to `FormFieldConfig` that controls field visibility based on user role. The config-driven approach makes this trivial — no code changes for new role-based rules.

### 12. 📝 i18n for labels and error messages
Use `@angular/localize` or a custom translation service to resolve `label` and validation `message` values from translation keys instead of hardcoded strings in the config.

### 13. 🪟 Modal / side-panel from grid actions
Extend `GridColumnConfig` with an `action` property that renders a button or link in the column (e.g., "Edit", "Delete", "View Details"). When clicked, it opens a modal or side panel whose content and form fields are also defined in the config.

```json
{
  "field": "actions",
  "headerName": "",
  "type": "action",
  "actions": [
    {
      "label": "Edit",
      "icon": "edit",
      "modal": "user-edit",
      "api": { "get": "/users/{id}", "save": "/users/{id}" }
    },
    {
      "label": "Delete",
      "icon": "trash",
      "confirm": "Delete this user?",
      "api": { "delete": "/users/{id}" }
    }
  ]
}
```

The grid component would:
1. Render an action column with buttons
2. On click, resolve `{id}` from the row data
3. Fetch modal content from the `get` endpoint
4. Render a config-driven form inside the modal
5. On save, call the `save` endpoint; on delete, call `delete`

This would make ag-Grid sections fully interactive — not just read-only tables but operational dashboards with create, read, update, and delete flows, all driven by JSON config.

### 14. 📊 Dashboard widget layout from config
Extend `DisplayConfig` to support a new section type `type: 'dashboard'` that composes multiple widgets into a grid layout. Each widget can be a form, a grid, action buttons, or a combination — all positioned by a layout system.

```json
{
  "type": "dashboard",
  "title": "User Management",
  "layout": {
    "columns": 3,
    "gap": 16
  },
  "widgets": [
    {
      "id": "stats-bar",
      "type": "statCards",
      "width": 3,
      "cards": [
        { "label": "Total Users", "api": "/api/users/count", "icon": "people" },
        { "label": "Active Today", "api": "/api/users/active-today", "icon": "trending" },
        { "label": "Pending Approval", "api": "/api/users/pending", "icon": "clock" }
      ]
    },
    {
      "id": "recent-users",
      "type": "grid",
      "width": 2,
      "title": "Recent Users",
      "gridOptions": {
        "columns": [
          { "field": "name", "headerName": "Name" },
          { "field": "role", "headerName": "Role" },
          { "field": "actions", "type": "action", "actions": [
            { "label": "Edit", "modal": "user-edit", "api": { "get": "/users/{id}" } }
          ]}
        ],
        "pageSize": 5
      },
      "api": { "list": "/api/users?limit=5" }
    },
    {
      "id": "quick-add",
      "type": "form",
      "width": 1,
      "title": "Quick Add User",
      "fields": [
        { "key": "name", "label": "Name", "type": "text", "validators": { "required": true } },
        { "key": "email", "label": "Email", "type": "email", "validators": { "required": true, "email": true } },
        { "key": "role", "label": "Role", "type": "select", "options": ["Admin", "Editor", "Viewer"], "validators": { "required": true } }
      ],
      "api": { "save": "/api/users" }
    }
  ]
}
```

The dashboard component would:
1. Parse the layout config to build a CSS Grid (or flexbox) with `columns` and `gap`
2. Each `widget` occupies `width` columns
3. Render each widget by its `type` — reusing the existing form and grid components, plus new widget types (`statCards`, `actionButtons`, `chart`)
4. Widgets can emit events that trigger actions in other widgets (e.g., "Quick Add" form submission refreshes the "Recent Users" grid)

This is the ultimate expression of config-driven UI — a full dashboard built entirely from JSON, with no application code changes between deployments.

---

## 📄 License

MIT

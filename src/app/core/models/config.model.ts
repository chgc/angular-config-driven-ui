/** Represents the full display configuration loaded from JSON or API */
export interface DisplayConfig {
  title: string;
  sections: SectionConfig[];
}

/** A single section — either a form or a data grid */
export interface SectionConfig {
  type: 'form' | 'grid';
  title: string;
  /** Fields used when type === 'form' */
  fields?: FormFieldConfig[];
  /** Grid options used when type === 'grid' */
  gridOptions?: GridConfig;
  /** API endpoints for this section */
  api?: ApiEndpoints;
  /** Cross-field validators (names referencing rules in validator rules.json) */
  formValidators?: string[];
}

/** Validator rules that can be specified in JSON config */
export interface FieldValidators {
  required?: boolean;
  email?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  /** Named custom validators resolved at runtime (e.g., "phoneFormat", "username") */
  custom?: string[];
}

/** A single form field definition */
export interface FormFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'select' | 'checkbox';
  options?: string[];
  placeholder?: string;
  validators: FieldValidators;
}

/** ag-Grid column / pagination config */
export interface GridConfig {
  columns: GridColumnConfig[];
  pagination?: boolean;
  pageSize?: number;
}

/** A single ag-Grid column definition (from config) */
export interface GridColumnConfig {
  field: string;
  headerName: string;
  width?: number;
  type?: 'text' | 'number' | 'boolean' | 'date';
  sortable?: boolean;
  filter?: boolean;
}

/** API endpoints for a section */
export interface ApiEndpoints {
  /** GET single record */
  get?: string;
  /** POST/PUT save */
  save?: string;
  /** GET list */
  list?: string;
}

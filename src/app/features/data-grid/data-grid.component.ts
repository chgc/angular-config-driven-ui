import { Component, OnInit, inject, signal, DestroyRef, ChangeDetectionStrategy } from '@angular/core';

import { AgGridAngular } from 'ag-grid-angular';
import type { ColDef, GridOptions } from 'ag-grid-community';
import { ModuleRegistry, ClientSideRowModelModule } from 'ag-grid-community';
import { ConfigService } from '../../core/services/config.service';
import { ApiService } from '../../core/services/api.service';
import { SectionConfig, GridColumnConfig } from '../../core/models/config.model';

// Register ag-Grid modules (only what we need)
ModuleRegistry.registerModules([ClientSideRowModelModule]);

@Component({
  selector: 'app-data-grid',
  standalone: true,
  imports: [AgGridAngular],
  templateUrl: './data-grid.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataGridComponent implements OnInit {
  protected configService = inject(ConfigService);
  private api = inject(ApiService);

  readonly config = this.configService.config;
  readonly loading = this.configService.loading;
  readonly error = this.configService.error;

  /** Row data loaded from API */
  readonly rowData = signal<unknown[]>([]);
  readonly gridLoading = signal(false);

  /** Computed column definitions from config */
  readonly columnDefs = signal<ColDef[]>([]);

  /** Computed grid options from config */
  readonly gridOptions = signal<GridOptions>({});

  ngOnInit(): void {
    this.configService.loadConfig();
  }

  /** Get grid sections from the config */
  get gridSections(): SectionConfig[] {
    const cfg = this.config();
    return cfg?.sections.filter((s) => s.type === 'grid') ?? [];
  }

  /** Called when ag-Grid is ready — load data if an API is configured */
  onGridReady(section: SectionConfig): void {
    // Build column defs
    if (section.gridOptions?.columns) {
      this.columnDefs.set(this.mapColumns(section.gridOptions.columns));
    }

    // Build grid options
    this.gridOptions.set({
      pagination: section.gridOptions?.pagination ?? true,
      paginationPageSize: section.gridOptions?.pageSize ?? 10,
    });

    // Load data
    if (section.api?.list) {
      this.gridLoading.set(true);
      this.api.list(section.api.list).subscribe({
        next: (data) => {
          this.rowData.set(data);
          this.gridLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load grid data:', err);
          this.gridLoading.set(false);
        },
      });
    } else {
      // Load mock data from assets if no API configured
      this.loadMockData();
    }
  }

  /** Map config column definitions to ag-Grid ColDef */
  private mapColumns(cols: GridColumnConfig[]): ColDef[] {
    return cols.map((c) => ({
      field: c.field,
      headerName: c.headerName,
      width: c.width,
      sortable: c.sortable ?? true,
      filter: c.filter ?? true,
      valueFormatter: c.type === 'boolean' ? booleanValueFormatter : undefined,
    }));
  }

  /** Load sample data when no backend API is available */
  private loadMockData(): void {
    this.rowData.set([
      { id: 1, name: 'Alice Wang', email: 'alice@example.com', role: 'Admin', active: true },
      { id: 2, name: 'Bob Chen', email: 'bob@example.com', role: 'Editor', active: true },
      { id: 3, name: 'Carol Lin', email: 'carol@example.com', role: 'Viewer', active: false },
      { id: 4, name: 'David Liu', email: 'david@example.com', role: 'Editor', active: true },
      { id: 5, name: 'Eva Chang', email: 'eva@example.com', role: 'Viewer', active: false },
      { id: 6, name: 'Frank Wu', email: 'frank@example.com', role: 'Admin', active: true },
      { id: 7, name: 'Grace Huang', email: 'grace@example.com', role: 'Editor', active: true },
      { id: 8, name: 'Henry Yang', email: 'henry@example.com', role: 'Viewer', active: false },
    ]);
  }
}

/** Boolean value formatter function — shows ✓/✗ instead of true/false */
function booleanValueFormatter(params: { value: unknown }): string {
  return params.value ? '✓' : '✗';
}

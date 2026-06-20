import { Injectable, inject, Inject, Optional } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../injection-tokens';

/**
 * Generic API service.
 * Uses injection token for configurable base URL.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = inject(API_BASE_URL);

  /** GET a list of resources */
  list<T>(endpoint: string): Observable<T[]> {
    return this.http.get<T[]>(`${this.baseUrl}${endpoint}`);
  }

  /** GET a single resource by ID */
  getById<T>(endpoint: string, id: string | number): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${endpoint}/${id}`);
  }

  /** POST — create */
  create<T>(endpoint: string, data: Partial<T>): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}${endpoint}`, data);
  }

  /** PUT — update */
  update<T>(endpoint: string, id: string | number, data: Partial<T>): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}${endpoint}/${id}`, data);
  }

  /** DELETE */
  delete<T>(endpoint: string, id: string | number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}${endpoint}/${id}`);
  }
}

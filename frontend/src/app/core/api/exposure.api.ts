import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { API_CONFIG } from '../config/api-config';
import type {
  ExposureRequest,
  ExposureResponse,
  MetaResponse,
  PolicyDetail,
  PolicyPoint,
} from './exposure.types';

// Owner: Dev B. The only place that knows the exposure backend's URLs.
// Errors pass through untouched: the caller decides what the user sees.

@Injectable({ providedIn: 'root' })
export class ExposureApi {
  private readonly http = inject(HttpClient);
  private readonly config = API_CONFIG.backend;

  meta(): Observable<MetaResponse> {
    return this.http.get<MetaResponse>(this.url('meta'));
  }

  points(): Observable<PolicyPoint[]> {
    return this.http.get<PolicyPoint[]>(this.url('points'));
  }

  /** Always calls the backend: there is no offline file for single policies. */
  policy(id: string): Observable<PolicyDetail> {
    return this.http.get<PolicyDetail>(`${this.config.baseUrl}/policies/${encodeURIComponent(id)}`);
  }

  /** In offline mode the result is a fixed snapshot, whatever the request says. */
  exposure(request: ExposureRequest): Observable<ExposureResponse> {
    const url = this.url('exposure');
    return this.config.useFixtures
      ? this.http.get<ExposureResponse>(url)
      : this.http.post<ExposureResponse>(url, request);
  }

  private url(name: 'meta' | 'points' | 'exposure'): string {
    const { useFixtures, fixtures, baseUrl, paths } = this.config;
    return useFixtures ? fixtures[name] : baseUrl + paths[name];
  }
}

/** The backend's own `{ error }` message, or a generic one when it sent none. */
export function apiErrorMessage(err: unknown): string {
  const message = err instanceof HttpErrorResponse ? err.error?.error : undefined;
  return typeof message === 'string' ? message : 'Exposure service unavailable';
}

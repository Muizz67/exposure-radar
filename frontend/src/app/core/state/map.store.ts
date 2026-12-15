import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API_CONFIG } from '../config/api-config';
import type { PolicyPoint } from '../api/exposure.types';

// Owner: Dev A. Map-only state. Policy points are fetched here with HttpClient directly
// (not through Dev B's ExposureApi) so the two branches never depend on each other.

@Injectable({ providedIn: 'root' })
export class MapStore {
  private readonly http = inject(HttpClient);
  private requested = false;

  readonly points = signal<PolicyPoint[]>([]);
  readonly pointsError = signal<string | null>(null);
  readonly radarOn = signal(false);
  /** Index into the radar frames; -1 = latest. */
  readonly radarFrame = signal(-1);

  loadPoints(): void {
    if (this.requested) return;
    this.requested = true;
    const { baseUrl, paths } = API_CONFIG.backend;
    this.http.get<PolicyPoint[]>(baseUrl + paths.points).subscribe({
      next: (p) => this.points.set(p),
      error: () => this.pointsError.set('Could not load policy locations'),
    });
  }

  toggleRadar(): void {
    this.radarOn.update((on) => !on);
  }

  setRadarFrame(i: number): void {
    this.radarFrame.set(i);
  }
}

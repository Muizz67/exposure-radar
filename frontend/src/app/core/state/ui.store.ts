import { Injectable, signal } from '@angular/core';
import type { LatLon } from '../api/exposure.types';

// SHARED STORE: cross-panel UI state. This is how the map (Dev A) and the
// results panel / drawers (Dev B) talk without importing each other.

export type Selection = { kind: 'policy'; id: string } | { kind: 'alert'; id: string };
export type ResultsTab = 'breakdown' | 'top' | 'warn' | 'alerts' | 'api';
export type GroupBy = 'city' | 'country' | 'type';
export interface MapFocus {
  point: LatLon;
  zoom: number;
  /** Increments on every focusOn, so focusing the same point twice still fires. */
  seq: number;
}

@Injectable({ providedIn: 'root' })
export class UiStore {
  readonly selection = signal<Selection | null>(null);
  readonly tab = signal<ResultsTab>('breakdown');
  readonly groupBy = signal<GroupBy>('city');
  readonly warned = signal<ReadonlySet<string>>(new Set());
  readonly focus = signal<MapFocus | null>(null);

  select(s: Selection): void {
    this.selection.set(s);
  }

  clearSelection(): void {
    this.selection.set(null);
  }

  setTab(t: ResultsTab): void {
    this.tab.set(t);
  }

  setGroupBy(g: GroupBy): void {
    this.groupBy.set(g);
  }

  toggleWarned(id: string): void {
    this.warned.update((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  focusOn(point: LatLon, zoom = 11): void {
    this.focus.update((f) => ({ point, zoom, seq: (f?.seq ?? 0) + 1 }));
  }
}

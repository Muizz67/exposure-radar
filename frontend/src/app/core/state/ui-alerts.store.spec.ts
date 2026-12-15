import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { DisasterAlert } from '../../types/disaster';
import { AlertsStore } from './alerts.store';
import { UiStore } from './ui.store';

describe('UiStore', () => {
  let ui: UiStore;
  beforeEach(() => (ui = TestBed.inject(UiStore)));

  it('selects and clears', () => {
    ui.select({ kind: 'policy', id: 'POL-00001' });
    expect(ui.selection()).toEqual({ kind: 'policy', id: 'POL-00001' });
    ui.clearSelection();
    expect(ui.selection()).toBeNull();
  });

  it('re-fires focus for the same point by bumping seq', () => {
    ui.focusOn({ lat: 3, lon: 101 });
    const first = ui.focus()!;
    ui.focusOn({ lat: 3, lon: 101 });
    expect(ui.focus()!.seq).toBe(first.seq + 1);
    expect(ui.focus()!.zoom).toBe(11);
  });

  it('toggles warned customers', () => {
    ui.toggleWarned('POL-1');
    expect(ui.warned().has('POL-1')).toBe(true);
    ui.toggleWarned('POL-1');
    expect(ui.warned().has('POL-1')).toBe(false);
  });
});

describe('AlertsStore (shared API)', () => {
  const alert = (id: string, severity: DisasterAlert['severity']): DisasterAlert => ({
    id, source: 'usgs', hazard: 'earthquake', severity, title: id, issuedAt: '2026-12-15T00:00:00Z',
    geometry: { kind: 'point', lat: 3, lon: 101 },
  });

  it('shows every alert when no severity is selected, and filters when one is', () => {
    const store = TestBed.inject(AlertsStore);
    store.alerts.set([alert('a', 'severe'), alert('b', 'minor')]);
    expect(store.visibleAlerts().map((a) => a.id)).toEqual(['a', 'b']);
    store.toggleSeverity('severe');
    expect(store.visibleAlerts().map((a) => a.id)).toEqual(['a']);
  });
});

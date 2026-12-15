import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DESIGN_META } from '../../../testing/design-meta';
import { GEORGE_TOWN } from '../../../testing/exposure-fixture';
import { WarnListExporter } from './warn-list-exporter';

describe('WarnListExporter', () => {
  let exporter: WarnListExporter;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    exporter = TestBed.inject(WarnListExporter);
    http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/meta').flush(DESIGN_META);
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.restoreAllMocks());

  it('requests the full list once and downloads it', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    exporter.export();
    exporter.export(); // a double click must not send a second request
    const call = http.expectOne((r) => r.body?.warn_limit === 10_000);
    expect(exporter.busy()).toBe(true);
    call.flush(GEORGE_TOWN);
    expect(click).toHaveBeenCalledOnce();
    expect(exporter.busy()).toBe(false);
  });

  it('reports a failure and can be used again', () => {
    exporter.export();
    http.expectOne((r) => r.body?.warn_limit === 10_000).flush(null, { status: 500, statusText: 'err' });
    expect(exporter.error()).toBe('Export failed: Exposure service unavailable');
    expect(exporter.busy()).toBe(false);
  });
});

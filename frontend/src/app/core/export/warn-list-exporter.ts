import { Injectable, inject, signal } from '@angular/core';
import { ExposureApi, apiErrorMessage } from '../api/exposure.api';
import { ExposureStore } from '../state/exposure.store';
import { UiStore } from '../state/ui.store';
import { warnListCsv } from './warn-csv';

const ALL_ROWS = 10_000; // the API's maximum warn_limit
const FILE_NAME = 'exposure-warn-list.csv';

// Owner: Dev B. Lives in core so any panel can start the export, including Dev A's top bar.
@Injectable({ providedIn: 'root' })
export class WarnListExporter {
  private readonly api = inject(ExposureApi);
  private readonly store = inject(ExposureStore);
  private readonly ui = inject(UiStore);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  /** The dashboard holds only the first 50 customers, so the full list is requested here. */
  export(): void {
    const request = this.store.request();
    if (!request || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.api.exposure({ ...request, warn_limit: ALL_ROWS }).subscribe({
      next: (result) => {
        download(warnListCsv(result.warn_list, this.ui.warned()));
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.error.set(`Export failed: ${apiErrorMessage(err)}`);
        this.busy.set(false);
      },
    });
  }
}

function download(csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = FILE_NAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

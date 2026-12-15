import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App layout shell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('renders the five layout regions from the design', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    for (const tag of ['app-top-bar', 'app-threshold-banner', 'app-map-stage', 'app-results-panel', 'app-drawer-host']) {
      expect(el.querySelector(tag), tag).not.toBeNull();
    }
  });

  it('puts the map stage and results panel side by side inside main', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    expect(main.querySelector('app-map-stage')).not.toBeNull();
    expect(main.querySelector('app-results-panel')).not.toBeNull();
    expect(main.className).toContain('lg:flex-row');
  });
});

import { describe, expect, it, vi } from 'vitest';
import type { PolicyPoint } from '../../core/api/exposure.types';
import { BAND_COLOR } from '../../shared/constants/bands';
import { PolicyDotsLayer } from './policy-dots-layer';

const POINTS: PolicyPoint[] = [
  ['P1', 5.4, 100.3, 3_500_000, 'home'],
  ['P2', 5.5, 100.4, 200_000, 'shop'],
];

describe('PolicyDotsLayer', () => {
  it('creates one marker per policy, grey until a result arrives', () => {
    const layer = new PolicyDotsLayer(() => {});
    layer.setPoints(POINTS);
    expect(layer.size).toBe(2);
    expect(layer.markerFor('P1')!.options.fillColor).toBe(BAND_COLOR.none);
  });

  it('colours and sizes affected policies by band, leaves others grey', () => {
    const layer = new PolicyDotsLayer(() => {});
    layer.setPoints(POINTS);
    layer.applyBands(new Map([['P1', 'high']]));
    expect(layer.markerFor('P1')!.options.fillColor).toBe(BAND_COLOR.high);
    expect(layer.markerFor('P1')!.getRadius()).toBeCloseTo(5.2, 5);
    expect(layer.markerFor('P2')!.options.fillColor).toBe(BAND_COLOR.none);
    expect(layer.markerFor('P2')!.getRadius()).toBe(1.1);
  });

  it('resets a policy to grey when it leaves the event', () => {
    const layer = new PolicyDotsLayer(() => {});
    layer.setPoints(POINTS);
    layer.applyBands(new Map([['P1', 'severe']]));
    layer.applyBands(new Map());
    expect(layer.markerFor('P1')!.options.fillColor).toBe(BAND_COLOR.none);
  });

  it('reports the policy id on click', () => {
    const onSelect = vi.fn();
    const layer = new PolicyDotsLayer(onSelect);
    layer.setPoints(POINTS);
    layer.markerFor('P2')!.fire('click');
    expect(onSelect).toHaveBeenCalledWith('P2');
  });
});

import { describe, expect, it } from 'vitest';
import { frameTimeLabel, parseRainViewer, radarTileUrl } from './rainviewer.parse';

describe('radarTileUrl', () => {
  it('builds the RainViewer tile template for a frame', () =>
    expect(radarTileUrl('https://tilecache.rainviewer.com', { time: 1, path: '/v2/radar/abc' })).toBe(
      'https://tilecache.rainviewer.com/v2/radar/abc/256/{z}/{x}/{y}/2/1_1.png',
    ));
});

describe('parseRainViewer', () => {
  it('reads host and past radar frames', () => {
    const raw = {
      host: 'https://tilecache.rainviewer.com',
      radar: { past: [{ time: 100, path: '/v2/radar/a' }, { time: 200, path: '/v2/radar/b' }] },
    };
    expect(parseRainViewer(raw)).toEqual({
      host: 'https://tilecache.rainviewer.com',
      frames: [{ time: 100, path: '/v2/radar/a' }, { time: 200, path: '/v2/radar/b' }],
    });
  });

  it('drops malformed frames and survives garbage', () => {
    expect(parseRainViewer({ host: 'https://tiles.example', radar: { past: [{ time: 'x' }, null, { time: 5, path: '/p' }] } }).frames).toEqual([
      { time: 5, path: '/p' },
    ]);
    expect(parseRainViewer(null)).toEqual({ host: '', frames: [] });
    expect(parseRainViewer({ radar: {} })).toEqual({ host: '', frames: [] });
  });

  it('rejects a host that is not https (tile URL must not be attacker-shaped)', () =>
    expect(parseRainViewer({ host: 'javascript:alert(1)', radar: { past: [{ time: 1, path: '/p' }] } }).host).toBe(''));
});

describe('frameTimeLabel', () => {
  it('shows the frame time in Kuala Lumpur time', () => expect(frameTimeLabel(1797292200)).toBe('07:50'));
});

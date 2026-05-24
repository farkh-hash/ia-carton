import { describe, it, expect, beforeEach } from 'vitest';
import {
  liveEmitter,
  emitLiveEvent,
  renderProgress,
  uploadProgress,
  publishProgress,
  loadLiveStatus,
  resetLiveStatus,
} from '../src/live/index.js';

beforeEach(() => {
  resetLiveStatus();
});

describe('liveEmitter', () => {
  it('is an EventEmitter', () => {
    expect(typeof liveEmitter.on).toBe('function');
    expect(typeof liveEmitter.emit).toBe('function');
  });

  it('emits events that listeners receive', () => {
    return new Promise<void>((resolve) => {
      liveEmitter.once('test-event', (data: unknown) => {
        expect(data).toEqual({ msg: 'hello' });
        resolve();
      });
      liveEmitter.emit('test-event', { msg: 'hello' });
    });
  });
});

describe('emitLiveEvent', () => {
  it('does not throw', () => {
    expect(() => emitLiveEvent({
      type: 'render',
      episodeId: 1,
      message: 'Starting render',
      progress: 0,
    })).not.toThrow();
  });
});

describe('renderProgress', () => {
  it('does not throw', () => {
    expect(() => renderProgress(1, 2, 5)).not.toThrow();
  });

  it('progress 5/5 adds to recentEvents', () => {
    renderProgress(1, 5, 5);
    const status = loadLiveStatus();
    expect(status.recentEvents.length).toBeGreaterThan(0);
  });
});

describe('uploadProgress', () => {
  it('does not throw', () => {
    expect(() => uploadProgress(1, 'youtube', 1024, 10240)).not.toThrow();
  });
});

describe('publishProgress', () => {
  it('does not throw', () => {
    expect(() => publishProgress(1, 'tiktok', 1, 3)).not.toThrow();
  });
});

describe('loadLiveStatus', () => {
  it('returns an object after reset', () => {
    const status = loadLiveStatus();
    expect(status).toBeDefined();
    expect(typeof status).toBe('object');
  });
});

describe('resetLiveStatus', () => {
  it('clears recentEvents', () => {
    emitLiveEvent({ type: 'render:progress', episodeId: 1, message: 'test', progress: 50 });
    resetLiveStatus();
    const status = loadLiveStatus();
    expect(status.recentEvents).toHaveLength(0);
  });
});

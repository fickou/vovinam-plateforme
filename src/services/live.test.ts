import { describe, expect, it, vi } from 'vitest';
import { notify, subscribe } from './live';

describe('mise à jour en direct', () => {
  it('regroupe les signaux puis s’arrête après désabonnement', () => {
    vi.useFakeTimers();
    const listener = vi.fn();
    const stop = subscribe(listener);
    notify();
    notify();
    vi.advanceTimersByTime(500);
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    notify();
    vi.advanceTimersByTime(500);
    expect(listener).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

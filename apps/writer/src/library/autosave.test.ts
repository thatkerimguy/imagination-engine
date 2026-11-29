import { describe, expect, it, vi } from 'vitest';
import { createAutosave } from './autosave.ts';

describe('createAutosave', () => {
  it('saves only the last value after the quiet period', () => {
    vi.useFakeTimers();
    const save = vi.fn();
    const a = createAutosave<string>(save, 500);
    a.push('a');
    vi.advanceTimersByTime(300);
    a.push('ab');
    vi.advanceTimersByTime(499);
    expect(save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(save).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledWith('ab');
    vi.useRealTimers();
  });
  it('flush saves immediately once, cancel drops the pending value', () => {
    vi.useFakeTimers();
    const save = vi.fn();
    const a = createAutosave<number>(save, 500);
    a.push(1);
    a.flush();
    a.flush();
    expect(save).toHaveBeenCalledTimes(1);
    a.push(2);
    a.cancel();
    vi.advanceTimersByTime(1000);
    expect(save).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

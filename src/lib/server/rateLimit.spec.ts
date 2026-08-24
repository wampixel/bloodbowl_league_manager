import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { evictStale, rateLimit, resetRateLimit } from './rateLimit';

const WINDOW_MS = 60_000;

let key = '';

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    key = `login:${Math.random()}`;
});

afterEach(() => {
    resetRateLimit(key);
    vi.useRealTimers();
});

describe('rateLimit', () => {
    it('lets the first call through', () => {
        expect(rateLimit(key, 3, WINDOW_MS)).toEqual({ limited: false, retryAfter: 0 });
    });

    it('lets exactly max calls through inside the window', () => {
        const results = [1, 2, 3].map(() => rateLimit(key, 3, WINDOW_MS));

        expect(results.every(result => !result.limited)).toBe(true);
    });

    it('limits the call that goes over max', () => {
        for (let attempt = 0; attempt < 3; attempt += 1)
            rateLimit(key, 3, WINDOW_MS);

        expect(rateLimit(key, 3, WINDOW_MS).limited).toBe(true);
    });

    it('reports the seconds left until the window resets', () => {
        rateLimit(key, 1, WINDOW_MS);
        vi.advanceTimersByTime(20_000);

        expect(rateLimit(key, 1, WINDOW_MS).retryAfter).toBe(40);
    });

    it('opens a fresh window once the previous one has expired', () => {
        rateLimit(key, 1, WINDOW_MS);
        expect(rateLimit(key, 1, WINDOW_MS).limited).toBe(true);

        vi.advanceTimersByTime(WINDOW_MS);

        expect(rateLimit(key, 1, WINDOW_MS).limited).toBe(false);
    });

    it('counts each key separately', () => {
        rateLimit(key, 1, WINDOW_MS);
        rateLimit(key, 1, WINDOW_MS);

        const other = `${key}:other`;
        expect(rateLimit(other, 1, WINDOW_MS).limited).toBe(false);
        resetRateLimit(other);
    });
});

describe('resetRateLimit', () => {
    it('clears the window so the next call starts over', () => {
        rateLimit(key, 1, WINDOW_MS);
        expect(rateLimit(key, 1, WINDOW_MS).limited).toBe(true);

        resetRateLimit(key);

        expect(rateLimit(key, 1, WINDOW_MS).limited).toBe(false);
    });

    it('is harmless on a key that was never seen', () => {
        expect(() => resetRateLimit('never-seen')).not.toThrow();
    });
});

describe('evictStale', () => {
    it('drops the windows whose reset time has passed', () => {
        rateLimit(key, 1, WINDOW_MS);

        expect(evictStale(Date.now() + WINDOW_MS)).toBe(1);
    });

    it('keeps the windows still running', () => {
        rateLimit(key, 1, WINDOW_MS);

        expect(evictStale(Date.now())).toBe(0);
    });

    it('leaves a kept window able to limit', () => {
        rateLimit(key, 1, WINDOW_MS);
        evictStale(Date.now());

        expect(rateLimit(key, 1, WINDOW_MS).limited).toBe(true);
    });

    it('reports nothing to evict on an empty store', () => {
        evictStale(Date.now() + WINDOW_MS);

        expect(evictStale(Date.now() + WINDOW_MS)).toBe(0);
    });
});

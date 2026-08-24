interface RateWindow {
    count: number
    reset: number
}

const windows = new Map<string, RateWindow>();

export interface RateLimitResult {
    limited: boolean
    retryAfter: number
}

export const rateLimit = (key: string, max: number, windowMs: number): RateLimitResult => {
    const now = Date.now();
    const current = windows.get(key);

    if (!current || current.reset <= now) {
        windows.set(key, { count: 1, reset: now + windowMs });
        return { limited: false, retryAfter: 0 };
    }

    current.count += 1;
    if (current.count > max)
        return { limited: true, retryAfter: Math.ceil((current.reset - now) / 1000) };

    return { limited: false, retryAfter: 0 };
};

export const resetRateLimit = (key: string): void => {
    windows.delete(key);
};

export const evictStale = (now: number): number => {
    let removed = 0;
    for (const [key, window] of windows)
        if (window.reset <= now) {
            windows.delete(key);
            removed += 1;
        }
    return removed;
};

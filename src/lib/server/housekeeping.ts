import { evictStale } from './rateLimit';
import { purgeExpiredSessions } from './session';

const HOUSEKEEPING_INTERVAL_MS = 1000 * 60 * 60;

let lastRun = 0;

export const housekeeping = async (now: number = Date.now()): Promise<void> => {
    if (now - lastRun < HOUSEKEEPING_INTERVAL_MS) return;

    lastRun = now;
    evictStale(now);
    await purgeExpiredSessions();
};

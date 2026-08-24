import { createHash, randomUUID } from 'node:crypto';
import { eq, lt } from 'drizzle-orm';
import { dev } from '$app/environment';

import { db } from './db';
import { sessionTable } from './db/schema';

import type { Cookies } from '@sveltejs/kit';
import type { User } from './db/schema';

export const SESSION_COOKIE = 'session';
export const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7;
const RENEW_WHEN_REMAINING_MS = SESSION_DURATION_MS / 2;

const digest = (token: string): string =>
    createHash('sha256').update(token).digest('hex');

const expiryFromNow = (): Date => new Date(Date.now() + SESSION_DURATION_MS);

export const createSession = async (user: string): Promise<string> => {
    const token = randomUUID();
    await db.insert(sessionTable).values({
        uid: digest(token),
        expire: expiryFromNow(),
        user,
    });
    return token;
};

export const setSessionCookie = (cookies: Cookies, token: string): void => {
    cookies.set(SESSION_COOKIE, token, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: !dev,
        maxAge: SESSION_DURATION_MS / 1000,
    });
};

export const verifySession = async (token: string): Promise<User | null> => {
    const uid = digest(token);
    const session = await db.query.sessionTable.findFirst({
        where: eq(sessionTable.uid, uid),
        with: { account: true },
    });

    if (!session) return null;

    if (session.expire.getTime() <= Date.now()) {
        await db.delete(sessionTable).where(eq(sessionTable.uid, uid));
        return null;
    }

    if (session.expire.getTime() - Date.now() < RENEW_WHEN_REMAINING_MS)
        await db.update(sessionTable)
            .set({ expire: expiryFromNow() })
            .where(eq(sessionTable.uid, uid));

    return session.account;
};

export const destroySession = async (token: string): Promise<void> => {
    await db.delete(sessionTable).where(eq(sessionTable.uid, digest(token)));
};

export const purgeExpiredSessions = async (): Promise<void> => {
    await db.delete(sessionTable).where(lt(sessionTable.expire, new Date()));
};

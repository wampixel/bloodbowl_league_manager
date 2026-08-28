import { housekeeping } from '$lib/server/housekeeping';
import { SESSION_COOKIE, verifySession } from '$lib/server/session';
import { LOCALE_COOKIE, resolveLocale } from '$lib/i18n';

import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
    await housekeeping();

    event.locals.locale = resolveLocale(event.cookies.get(LOCALE_COOKIE));

    const token = event.cookies.get(SESSION_COOKIE);
    if (token) {
        const account = await verifySession(token);
        if (account)
            event.locals.user = {
                uid: account.uid,
                username: account.username,
                email: account.email,
            };
        else
            event.cookies.delete(SESSION_COOKIE, { path: '/' });
    }

    return resolve(event, {
        transformPageChunk: ({ html }) => html.replace('%app.lang%', event.locals.locale),
    });
};

import { dev } from '$app/environment';
import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

import { findByEmail } from '$lib/server/db/query/user';
import { rateLimit } from '$lib/server/rateLimit';
import { SESSION_COOKIE, SESSION_DURATION_MS, createSession } from '$lib/server/session';

import type { Actions, PageServerLoad } from './$types';

const DUMMY_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export const load: PageServerLoad = async ({ locals }) => {
    if (locals.user) redirect(303, '/');
    return {};
};

export const actions: Actions = {
    default: async ({ request, cookies, getClientAddress }) => {
        const limit = rateLimit(`login:${getClientAddress()}`, 10, 60_000);
        if (limit.limited)
            return fail(429, { email: '', message: 'Trop de tentatives, réessayez plus tard.' });

        const form = await request.formData();
        const email = String(form.get('email') ?? '').trim();
        const password = String(form.get('password') ?? '');

        if (!email || !password)
            return fail(400, { email, message: 'E-mail et mot de passe requis.' });

        const account = await findByEmail(email);
        const valid = await bcrypt.compare(password, account?.passphrase ?? DUMMY_HASH);

        if (!account || !valid)
            return fail(401, { email, message: 'E-mail ou mot de passe invalide.' });

        const token = await createSession(account.uid);
        cookies.set(SESSION_COOKIE, token, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: !dev,
            maxAge: SESSION_DURATION_MS / 1000,
        });

        redirect(303, '/');
    },
};

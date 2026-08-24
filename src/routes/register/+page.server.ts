import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

import { translate } from '$lib/i18n';
import { findByEmail, insertUser } from '$lib/server/db/query/user';
import { rateLimit } from '$lib/server/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/session';

import type { Actions, PageServerLoad } from './$types';

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;
const NAME_MIN = 2;
const NAME_MAX = 60;

export const load: PageServerLoad = async ({ locals }) => {
    if (locals.user) redirect(303, '/');
    return {};
};

export const actions: Actions = {
    default: async ({ request, cookies, getClientAddress, locals }) => {
        const limit = rateLimit(`register:${getClientAddress()}`, 5, 60_000);
        if (limit.limited)
            return fail(429, {
                email: '',
                username: '',
                message: translate(locals.locale, 'tTooManyAttempts'),
            });

        const form = await request.formData();
        const email = String(form.get('email') ?? '').trim();
        const username = String(form.get('username') ?? '').trim();
        const password = String(form.get('password') ?? '');
        const invalid = { email, username };

        if (!email.includes('@') || email.length > 256)
            return fail(400, { ...invalid, message: translate(locals.locale, 'tEmailInvalid') });

        if (username.length < NAME_MIN || username.length > NAME_MAX)
            return fail(400, { ...invalid, message: translate(locals.locale, 'tCoachNameRequired') });

        if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD)
            return fail(400, {
                ...invalid,
                message: translate(locals.locale, 'tPasswordLength', {
                    min: MIN_PASSWORD,
                    max: MAX_PASSWORD,
                }),
            });

        if (await findByEmail(email))
            return fail(409, { ...invalid, message: translate(locals.locale, 'tEmailTaken') });

        const account = await insertUser({
            email,
            username,
            passphrase: await bcrypt.hash(password, 10),
        });

        setSessionCookie(cookies, await createSession(account.uid));

        redirect(303, '/');
    },
};

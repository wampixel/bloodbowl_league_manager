import { fail, redirect } from '@sveltejs/kit';
import bcrypt from 'bcryptjs';

import { translator } from '$lib/i18n';
import { readText, safePath } from '$lib/server/form';
import { findByEmail } from '$lib/server/db/query/user';
import { rateLimit } from '$lib/server/rateLimit';
import { createSession, setSessionCookie } from '$lib/server/session';

import type { Actions, PageServerLoad } from './$types';

const DUMMY_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

export const load: PageServerLoad = async ({ locals, url }) => {
    if (locals.user) redirect(303, safePath(url.searchParams.get('next')) ?? '/');
    return {};
};

export const actions: Actions = {
    default: async ({ request, cookies, getClientAddress, locals, url }) => {
        const t = translator(locals);

        const limit = rateLimit(`login:${getClientAddress()}`, 10, 60_000);
        if (limit.limited)
            return fail(429, { email: '', message: t('tTooManyAttempts') });

        const form = await request.formData();
        const email = readText(form, 'email');
        const password = String(form.get('password') ?? '');

        if (!email || !password)
            return fail(400, { email, message: t('tCredentialsRequired') });

        const account = await findByEmail(email);
        const valid = await bcrypt.compare(password, account?.passphrase ?? DUMMY_HASH);

        if (!account || !valid)
            return fail(401, { email, message: t('tCredentialsInvalid') });

        setSessionCookie(cookies, await createSession(account.uid));

        redirect(303, safePath(url.searchParams.get('next')) ?? '/');
    },
};

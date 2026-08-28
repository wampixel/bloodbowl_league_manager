import { redirect } from '@sveltejs/kit';

import { LOCALE_COOKIE, isLocale } from '$lib/i18n';

import type { RequestHandler } from './$types';

const ONE_YEAR = 60 * 60 * 24 * 365;

export const POST: RequestHandler = async ({ request, cookies, url }) => {
    const form = await request.formData();
    const next = form.get('locale');
    const back = form.get('redirectTo');

    if (typeof next === 'string' && isLocale(next))
        cookies.set(LOCALE_COOKIE, next, {
            path: '/',
            httpOnly: false,
            sameSite: 'lax',
            maxAge: ONE_YEAR,
        });

    const target = typeof back === 'string' && back.startsWith('/') ? back : '/';
    redirect(303, new URL(target, url.origin).pathname);
};

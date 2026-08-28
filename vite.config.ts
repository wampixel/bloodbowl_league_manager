import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import { sveltekit } from '@sveltejs/kit/vite';

export default defineConfig({
    plugins: [tailwindcss(), sveltekit()],
    test: {
        expect: { requireAssertions: true },
        coverage: {
            provider: 'v8',
            reporter: ['text-summary', 'lcov'],
            include: [
                'src/lib/server/rules/**/*.ts',
                'src/lib/server/rateLimit.ts',
                'src/lib/server/form.ts',
                'src/lib/i18n/*.ts',
                'src/lib/utils/*.ts',
            ],
            exclude: ['src/**/*.{test,spec}.{js,ts}', 'src/**/*.d.ts'],
            thresholds: { lines: 70, statements: 70, functions: 70, branches: 70 },
        },
        projects: [
            {
                extends: './vite.config.ts',
                test: {
                    name: 'client',
                    browser: {
                        enabled: true,
                        provider: playwright(),
                        instances: [{ browser: 'chromium', headless: true }],
                    },
                    include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
                    exclude: ['src/lib/server/**'],
                },
            },
            {
                extends: './vite.config.ts',
                test: {
                    name: 'server',
                    environment: 'node',
                    include: ['src/**/*.{test,spec}.{js,ts}'],
                    exclude: ['src/**/*.svelte.{test,spec}.{js,ts}'],
                },
            },
        ],
    },
});

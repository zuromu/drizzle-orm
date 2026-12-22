import { describe, expect, test } from 'vitest';
import { isConfig } from '~/utils.ts';

describe('isConfig', () => {
	test('accepts connection config with a mode', () => {
		expect(isConfig({ connection: 'mysql://user:pass@127.0.0.1:3306/app', mode: 'default' })).toBe(true);
		expect(isConfig({ connection: 'mysql://user:pass@127.0.0.1:3306/app', mode: 'planetscale' })).toBe(true);
		expect(isConfig({ connection: 'mysql://user:pass@127.0.0.1:3306/app', mode: undefined })).toBe(true);
	});

	test('rejects connection config with an unknown mode', () => {
		expect(isConfig({ connection: 'mysql://user:pass@127.0.0.1:3306/app', mode: 'unknown' })).toBe(false);
	});
});

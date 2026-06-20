// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
//
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
	loadFromRef,
	loadFromPaste,
	getCachedCatalog,
	clearCatalogCache,
} from '$lib/stores/gemaraCatalogs';

const body = {
	metadata: { id: 'mara-controls', version: '0.3.0', title: 'MARA Controls' },
	controls: [{ id: 'MARA-VS-007', title: 'Vector store tenant isolation' }],
};

const coords = { namespace: 'finos', catalogId: 'mara-controls', version: '0.3.0' };

beforeEach(() => clearCatalogCache());
afterEach(() => vi.unstubAllGlobals());

describe('gemaraCatalogs store', () => {
	it('loadFromRef fetches, parses, captures the digest/hub-url, and caches', async () => {
		const fetchMock = vi.fn(
			async () =>
				new Response(JSON.stringify(body), {
					status: 200,
					headers: { 'X-Gemara-Manifest-Digest': 'sha256:xyz' },
				}),
		);
		vi.stubGlobal('fetch', fetchMock);

		const loaded = await loadFromRef(coords);
		expect(loaded.catalog.controls[0]!.id).toBe('MARA-VS-007');
		expect(loaded.ref.manifestDigest).toBe('sha256:xyz');
		expect(loaded.ref.hubUrl).toContain('/v1/catalogs/finos/mara-controls/versions/0.3.0');

		// Second call is served from cache (no second fetch).
		await loadFromRef(coords);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(getCachedCatalog(coords)).toBeDefined();
	});

	it('loadFromPaste parses JSON and derives the ref from catalog metadata', () => {
		const loaded = loadFromPaste(JSON.stringify(body));
		expect(loaded.ref).toMatchObject({ namespace: 'pasted', catalogId: 'mara-controls', version: '0.3.0' });
		expect(loaded.catalog.controls).toHaveLength(1);
	});

	it('loadFromPaste parses YAML (the grcli unpack format)', () => {
		const yaml = [
			'metadata:',
			'  id: mara-controls',
			'  version: 0.3.0',
			'controls:',
			'  - id: MARA-VS-007',
			'    title: Vector store tenant isolation',
		].join('\n');
		const loaded = loadFromPaste(yaml);
		expect(loaded.ref.catalogId).toBe('mara-controls');
		expect(loaded.catalog.controls[0]!.id).toBe('MARA-VS-007');
	});

	it('loadFromPaste honours coordinate hints', () => {
		const loaded = loadFromPaste(JSON.stringify(body), { namespace: 'acme' });
		expect(loaded.ref.namespace).toBe('acme');
	});

	it('loadFromRef surfaces hub errors', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(JSON.stringify({ error: 'store_error', detail: 'list failed' }), { status: 500 })),
		);
		await expect(loadFromRef({ namespace: 'x', catalogId: 'y', version: '1' })).rejects.toMatchObject({
			status: 500,
		});
	});
});

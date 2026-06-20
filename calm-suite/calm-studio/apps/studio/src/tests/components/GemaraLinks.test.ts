// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import GemaraLinks from '$lib/properties/GemaraLinks.svelte';
import { applyFromJson, upsertDecorator, getModel, resetModel } from '$lib/stores/calmModel.svelte';
import { buildGemaraDecorator, type CalmArchitecture } from '@calmstudio/calm-core';

const ref = { namespace: 'finos', catalogId: 'mara-controls', version: '0.3.0' };
const control = { id: 'MARA-VS-007', title: 'Vector store tenant isolation' };

const arch: CalmArchitecture = {
	nodes: [{ 'unique-id': 'vector-store', 'node-type': 'database', name: 'Vector Store', description: 'RAG store' }],
	relationships: [],
};

beforeEach(() => resetModel());

describe('GemaraLinks', () => {
	it('shows an empty hint when nothing is bound', async () => {
		applyFromJson(arch);
		const utils = render(GemaraLinks, { props: { elementId: 'vector-store', onmutate: vi.fn() } });
		await fireEvent.click(utils.getByRole('button', { name: /gemara links/i }));
		expect(utils.getByText(/no gemara controls bound/i)).toBeTruthy();
	});

	it('renders a first-class card for a bound control with an unverified badge', async () => {
		applyFromJson(arch);
		upsertDecorator(buildGemaraDecorator({ kind: 'control', catalogRef: ref, control, appliesTo: ['vector-store'] }));

		const utils = render(GemaraLinks, { props: { elementId: 'vector-store', onmutate: vi.fn() } });
		await fireEvent.click(utils.getByRole('button', { name: /gemara links/i }));

		expect(utils.getByText('MARA-VS-007')).toBeTruthy();
		expect(utils.getByText('finos/mara-controls@0.3.0')).toBeTruthy();
		expect(utils.getByText(/unverified/i)).toBeTruthy();
	});

	it('reacts to a binding added after mount', async () => {
		applyFromJson(arch);
		const utils = render(GemaraLinks, { props: { elementId: 'vector-store', onmutate: vi.fn() } });

		// No badge yet.
		expect(utils.queryByText('1')).toBeNull();

		upsertDecorator(buildGemaraDecorator({ kind: 'catalog', catalogRef: ref, appliesTo: ['vector-store'] }));

		expect(await utils.findByText('1')).toBeTruthy();
	});

	it('removes a binding and notifies via onmutate', async () => {
		applyFromJson(arch);
		const d = buildGemaraDecorator({ kind: 'catalog', catalogRef: ref, appliesTo: ['vector-store'] });
		upsertDecorator(d);
		const onmutate = vi.fn();

		const utils = render(GemaraLinks, { props: { elementId: 'vector-store', onmutate } });
		await fireEvent.click(utils.getByRole('button', { name: /gemara links/i }));
		await fireEvent.click(utils.getByRole('button', { name: /remove gemara link/i }));

		expect(getModel().decorators).toBeUndefined();
		expect(onmutate).toHaveBeenCalled();
	});
});

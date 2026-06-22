// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import DetailsLinkSection from '$lib/properties/DetailsLinkSection.svelte';
import { applyFromJson, getModel, resetModel } from '$lib/stores/calmModel.svelte';
import type { Node } from '@xyflow/svelte';
import type { CalmArchitecture } from '@calmstudio/calm-core';

beforeEach(() => resetModel());

const nodeFor = (details?: Record<string, string>): Node =>
	({ id: 'agent-layer', data: { calmId: 'agent-layer', label: 'Agent Layer', details } }) as unknown as Node;

const archWith = (details?: Record<string, string>): CalmArchitecture => ({
	nodes: [{ 'unique-id': 'agent-layer', 'node-type': 'system', name: 'Agent Layer', description: 'x', ...(details ? { details } : {}) }],
	relationships: [],
});

const detailsOf = (id: string) =>
	(getModel().nodes.find((n) => n['unique-id'] === id) as { details?: unknown }).details;

describe('DetailsLinkSection — authoring the C4 link', () => {
	it('writes details.detailed-architecture + required-pattern into the model', async () => {
		applyFromJson(archWith());
		const utils = render(DetailsLinkSection, { props: { node: nodeFor(), onmutate: vi.fn() } });
		await fireEvent.click(utils.getByRole('button', { name: /detailed architecture/i }));

		const da = utils.getByPlaceholderText(/detailed CALM document/i);
		await fireEvent.input(da, { target: { value: 'https://x/agent-layer.arch.json' } });
		await fireEvent.blur(da);
		expect(detailsOf('agent-layer')).toEqual({ 'detailed-architecture': 'https://x/agent-layer.arch.json' });

		const rp = utils.getByPlaceholderText(/pattern it must conform to/i);
		await fireEvent.input(rp, { target: { value: 'https://x/agent-layer.pattern.json' } });
		await fireEvent.blur(rp);
		expect(detailsOf('agent-layer')).toEqual({
			'detailed-architecture': 'https://x/agent-layer.arch.json',
			'required-pattern': 'https://x/agent-layer.pattern.json',
		});
	});

	it('removes details when the link is cleared', async () => {
		applyFromJson(archWith({ 'detailed-architecture': 'https://x/a.json' }));
		const utils = render(DetailsLinkSection, {
			props: { node: nodeFor({ 'detailed-architecture': 'https://x/a.json' }) },
		});
		// section auto-expands when the node is already linked
		const da = utils.getByPlaceholderText(/detailed CALM document/i);
		await fireEvent.input(da, { target: { value: '' } });
		await fireEvent.blur(da);
		expect(detailsOf('agent-layer')).toBeUndefined();
	});
});

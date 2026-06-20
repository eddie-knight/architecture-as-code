// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import PropertiesPanel from '$lib/properties/PropertiesPanel.svelte';
import { resetModel, upsertDecorator } from '$lib/stores/calmModel.svelte';
import { buildGemaraDecorator, GEMARA_ARCHITECTURE_SCOPE } from '@calmstudio/calm-core';

const ccc = { namespace: 'finos', catalogId: 'ccc-marefarch-controls', version: '0.1.0' };

beforeEach(() => resetModel());

describe('PropertiesPanel architecture surface', () => {
	it('shows the Architecture panel with a Decorators group nesting the three sub-sections', async () => {
		const utils = render(PropertiesPanel, {
			props: { selectedNode: null, selectedEdge: null, onmutate: vi.fn() },
		});
		expect(utils.getByText('Architecture')).toBeTruthy();

		// The three are nested under one foldable "Decorators" group.
		const group = utils.getByRole('button', { name: /decorators/i, expanded: false });
		await fireEvent.click(group);

		expect(utils.getByRole('button', { name: /requirements/i, expanded: false })).toBeTruthy();
		expect(utils.getByRole('button', { name: /guidance/i, expanded: false })).toBeTruthy();
		expect(utils.getByRole('button', { name: /custom/i, expanded: false })).toBeTruthy();
	});

	it('lists an architecture-scoped binding in the Architecture panel', () => {
		upsertDecorator(
			buildGemaraDecorator({ kind: 'catalog', catalogRef: ccc, appliesTo: [GEMARA_ARCHITECTURE_SCOPE] }),
		);
		const utils = render(PropertiesPanel, {
			props: { selectedNode: null, selectedEdge: null, onmutate: vi.fn() },
		});
		// Section badge shows the bound count.
		expect(utils.getByText('1')).toBeTruthy();
	});
});

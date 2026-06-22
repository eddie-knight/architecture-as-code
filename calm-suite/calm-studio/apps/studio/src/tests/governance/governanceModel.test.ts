// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect } from 'vitest';
import { buildGovernanceView } from '$lib/governance/governanceModel';
import type { GemaraControl, GemaraGuideline } from '@calmstudio/calm-core';

const guidelines: GemaraGuideline[] = [
	{ id: 'AIR-PREV-002', title: 'Data Filtering' },
	{ id: 'AIR-DET-001', title: 'AI Data Leakage Detection' },
	{ id: 'AIR-PREV-014', title: 'Encryption' },
];

const controls: GemaraControl[] = [
	{ id: 'CCC.MARefArc.CN01', title: 'Knowledge Layer filtering', guidelines: [{ catalogId: 'finos-air', entryIds: ['AIR-PREV-002'] }] },
	{ id: 'CCC.MARefArc.CN04', title: 'Vector isolation', guidelines: [{ catalogId: 'finos-air', entryIds: ['AIR-PREV-002', 'AIR-PREV-014'] }] },
];

describe('buildGovernanceView', () => {
	it('joins controls to the guidelines they satisfy (canonical link)', () => {
		const v = buildGovernanceView({
			guidelines,
			controlCatalogs: [{ id: 'ccc.marefarc.cn', controls }],
		});
		const byId = Object.fromEntries(v.guidelines.map((g) => [g.guideline.id, g]));
		expect(byId['AIR-PREV-002']!.controls.map((c) => c.control.id)).toEqual(['CCC.MARefArc.CN01', 'CCC.MARefArc.CN04']);
		expect(byId['AIR-PREV-014']!.controls.map((c) => c.control.id)).toEqual(['CCC.MARefArc.CN04']);
		expect(byId['AIR-DET-001']!.controls).toHaveLength(0);
		expect(v.coverage).toEqual({ withControls: 2, total: 3 });
	});

	it('orders recommended guidelines first (single deduplicated list)', () => {
		const v = buildGovernanceView({
			guidelines,
			recommendedIds: new Set(['AIR-DET-001']),
			controlCatalogs: [{ id: 'ccc.marefarc.cn', controls }],
		});
		expect(v.guidelines[0]!.guideline.id).toBe('AIR-DET-001');
		expect(v.guidelines[0]!.recommended).toBe(true);
		// each guideline appears exactly once
		expect(new Set(v.guidelines.map((g) => g.guideline.id)).size).toBe(3);
	});

	it('arch scope (no recommendations) keeps original guidance order', () => {
		const v = buildGovernanceView({ guidelines, controlCatalogs: [] });
		expect(v.guidelines.map((g) => g.guideline.id)).toEqual(['AIR-PREV-002', 'AIR-DET-001', 'AIR-PREV-014']);
		expect(v.guidelines.every((g) => !g.recommended)).toBe(true);
		expect(v.coverage.withControls).toBe(0);
	});
});

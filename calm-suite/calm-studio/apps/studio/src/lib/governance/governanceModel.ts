// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
//
// SPDX-License-Identifier: Apache-2.0

/**
 * governanceModel.ts — pure join of guidance (AIGF) and controls (CCC) into the
 * connected view. The connection is canonical: each control declares the
 * guideline(s) it satisfies (`control.guidelines`), so we index controls by
 * guideline id and surface, per guideline, the controls that implement it.
 *
 * No Svelte/DOM — unit-testable.
 */

import type { GemaraControl, GemaraGuideline } from '@calmstudio/calm-core';

/** A control (from some catalog) that satisfies a guideline. */
export interface GovernanceControl {
	catalogId: string;
	control: GemaraControl;
	/** Durable citation for the control catalog (for the attestation requirement-url). */
	citationUrl?: string;
}

/** A guideline with the controls that satisfy it (+ whether it's recommended). */
export interface GovernanceGuideline {
	guideline: GemaraGuideline;
	recommended: boolean;
	controls: GovernanceControl[];
}

export interface GovernanceView {
	guidelines: GovernanceGuideline[];
	/** Guidelines that have at least one satisfying control, out of the total. */
	coverage: { withControls: number; total: number };
}

export interface ControlCatalogInput {
	/** The control catalog's id (e.g. 'ccc.marefarc.cn'). */
	id: string;
	controls: GemaraControl[];
	/** Durable citation (e.g. the catalog's grc.store hub URL). */
	citationUrl?: string;
}

export interface BuildGovernanceViewInput {
	guidelines: GemaraGuideline[];
	/** Guideline ids recommended for the selected node-type ('' set ⇒ arch scope). */
	recommendedIds?: ReadonlySet<string>;
	controlCatalogs: ControlCatalogInput[];
}

/**
 * Index controls by the guideline ids they reference, then present guidelines
 * recommended-first (single, de-duplicated ordering — not two sections).
 */
export function buildGovernanceView(input: BuildGovernanceViewInput): GovernanceView {
	const recommended = input.recommendedIds ?? new Set<string>();

	const byGuideline = new Map<string, GovernanceControl[]>();
	for (const cat of input.controlCatalogs) {
		for (const control of cat.controls) {
			for (const ref of control.guidelines ?? []) {
				for (const gid of ref.entryIds) {
					const gc: GovernanceControl = {
						catalogId: cat.id,
						control,
						...(cat.citationUrl !== undefined ? { citationUrl: cat.citationUrl } : {}),
					};
					const list = byGuideline.get(gid);
					if (list) list.push(gc);
					else byGuideline.set(gid, [gc]);
				}
			}
		}
	}

	const guidelines: GovernanceGuideline[] = input.guidelines
		.map((g) => ({
			guideline: g,
			recommended: recommended.has(g.id),
			controls: byGuideline.get(g.id) ?? [],
		}))
		// recommended first, otherwise stable (original guidance order).
		.sort((a, b) => Number(b.recommended) - Number(a.recommended));

	const withControls = guidelines.filter((g) => g.controls.length > 0).length;
	return { guidelines, coverage: { withControls, total: guidelines.length } };
}

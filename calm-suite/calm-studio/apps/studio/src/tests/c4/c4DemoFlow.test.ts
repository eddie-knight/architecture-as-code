// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

// Integration: walk the REAL reference series through the engine the way the
// +page handlers do (resolve a node's detailed-architecture → navigate), and
// assert the identity-continuity guarantee holds across the whole series.

import { describe, it, expect, beforeEach } from 'vitest';
import {
	registerC4DemoSeries,
	resolveC4Document,
	documentHasNode,
	clearC4Documents,
	C4_DEMO_ROOT_REF,
} from '$lib/c4/c4Documents.svelte';
import {
	enterDocNavigation,
	navigateToDoc,
	navigateUpToDoc,
	getDocStack,
	getC4Level,
	resetC4State,
} from '$lib/c4/c4State.svelte';
import type { CalmNode } from '@calmstudio/calm-core';

const NS = 'https://calm.finos.org/marefarch';
const linkOf = (n: CalmNode): string | undefined =>
	(n.details as { 'detailed-architecture'?: string } | undefined)?.['detailed-architecture'];

beforeEach(() => {
	clearC4Documents();
	resetC4State();
});

describe('C4 demo flow (real series, end to end)', () => {
	it('walks Context → Container → Component by resolving real links', () => {
		const root = registerC4DemoSeries();
		const rootDoc = resolveC4Document(C4_DEMO_ROOT_REF)!;
		enterDocNavigation(C4_DEMO_ROOT_REF, rootDoc.title, rootDoc.level);
		expect(getC4Level()).toBe('context');

		// drill agent-layer (handleSeriesDrill: read link → resolve → navigate)
		const agentLayerNode = root.nodes.find((n) => n['unique-id'] === 'agent-layer')!;
		const layerDoc = resolveC4Document(linkOf(agentLayerNode)!)!;
		expect(documentHasNode(layerDoc.doc, 'agent-layer')).toBe(true); // identity continuity
		expect(navigateToDoc(layerDoc.ref, agentLayerNode.name, layerDoc.level)).toBe('container');

		// drill agent-runtime → component
		const runtimeNode = layerDoc.doc.nodes.find((n) => n['unique-id'] === 'agent-runtime')!;
		const compDoc = resolveC4Document(linkOf(runtimeNode)!)!;
		expect(documentHasNode(compDoc.doc, 'agent-runtime')).toBe(true);
		expect(navigateToDoc(compDoc.ref, runtimeNode.name, compDoc.level)).toBe('component');

		expect(getDocStack().map((d) => d.level)).toEqual(['context', 'container', 'component']);
		expect(getDocStack().map((d) => d.label)).toEqual(['Multi-Agent Reference Architecture', 'Agent Layer', 'Agent Runtime']);

		// breadcrumb back to root
		expect(navigateUpToDoc(0)?.ref).toBe(C4_DEMO_ROOT_REF);
		expect(getC4Level()).toBe('context');
	});

	it('each document declares the C4 level matching its position', () => {
		registerC4DemoSeries();
		expect(resolveC4Document(C4_DEMO_ROOT_REF)!.level).toBe('context');
		expect(resolveC4Document(`${NS}/agent-layer.arch.json`)!.level).toBe('container');
		expect(resolveC4Document(`${NS}/agent-runtime.component.arch.json`)!.level).toBe('component');
	});

	it('identity continuity holds for every link in the series', () => {
		registerC4DemoSeries();
		// breadth-first: every detailed-architecture link in any registered doc must
		// resolve, and the target must contain the node it elaborates.
		const seen = new Set<string>();
		const queue = [C4_DEMO_ROOT_REF];
		let checked = 0;
		while (queue.length) {
			const ref = queue.shift()!;
			if (seen.has(ref)) continue;
			seen.add(ref);
			const entry = resolveC4Document(ref);
			expect(entry, `ref resolves: ${ref}`).toBeDefined();
			for (const n of entry!.doc.nodes) {
				const link = linkOf(n);
				if (!link) continue;
				const target = resolveC4Document(link);
				expect(target, `link resolves: ${link}`).toBeDefined();
				expect(documentHasNode(target!.doc, n['unique-id']), `${n['unique-id']} present in ${link}`).toBe(true);
				checked++;
				queue.push(link);
			}
		}
		// the series has at least the agent-layer + agent-runtime links
		expect(checked).toBeGreaterThanOrEqual(2);
	});
});

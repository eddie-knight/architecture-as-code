// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, beforeEach } from 'vitest';
import {
	registerC4DemoSeries,
	resolveC4Document,
	hasC4Documents,
	clearC4Documents,
	C4_DEMO_ROOT_REF,
} from '$lib/c4/c4Documents.svelte';
import {
	enterDocNavigation,
	navigateToDoc,
	navigateUpToDoc,
	getDocStack,
	getCurrentDocRef,
	isDocNavigation,
	resetC4State,
	getC4Level,
} from '$lib/c4/c4State.svelte';

const NS = 'https://calm.finos.org/marefarch';

beforeEach(() => {
	clearC4Documents();
	resetC4State();
});

describe('C4 document set', () => {
	it('registers the demo series and returns the Context document', () => {
		const root = registerC4DemoSeries();
		expect(hasC4Documents()).toBe(true);
		expect(root.nodes.some((n) => n['unique-id'] === 'multi-agent-system')).toBe(true);
	});

	it('resolves the full drill chain Context → agent-layer → agent-runtime', () => {
		const root = registerC4DemoSeries();
		// Context's agent-layer node links to the agent-layer document.
		const agentLayerNode = root.nodes.find((n) => n['unique-id'] === 'agent-layer')!;
		const layerRef = (agentLayerNode.details as { 'detailed-architecture'?: string })['detailed-architecture']!;
		expect(layerRef).toBe(`${NS}/agent-layer.arch.json`);
		const layerDoc = resolveC4Document(layerRef);
		expect(layerDoc?.title).toBe('Agent Layer');

		// agent-layer's agent-runtime node links to the component document.
		const runtimeNode = layerDoc!.doc.nodes.find((n) => n['unique-id'] === 'agent-runtime')!;
		const compRef = (runtimeNode.details as { 'detailed-architecture'?: string })['detailed-architecture']!;
		expect(compRef).toBe(`${NS}/agent-runtime.component.arch.json`);
		expect(resolveC4Document(compRef)?.title).toBe('Agent Runtime');
	});

	it('returns undefined for an unregistered ref, and clears', () => {
		registerC4DemoSeries();
		expect(resolveC4Document('https://example.com/nope.json')).toBeUndefined();
		clearC4Documents();
		expect(hasC4Documents()).toBe(false);
		expect(resolveC4Document(C4_DEMO_ROOT_REF)).toBeUndefined();
	});
});

describe('C4 document navigation state', () => {
	it('walks Context → Container → Component and back', () => {
		enterDocNavigation(`${NS}/context.arch.json`, 'Multi-Agent System');
		expect(isDocNavigation()).toBe(true);
		expect(getC4Level()).toBe('context');
		expect(getCurrentDocRef()).toBe(`${NS}/context.arch.json`);

		expect(navigateToDoc(`${NS}/agent-layer.arch.json`, 'Agent Layer')).toBe('container');
		expect(getC4Level()).toBe('container');

		expect(navigateToDoc(`${NS}/agent-runtime.component.arch.json`, 'Agent Runtime')).toBe('component');
		expect(getDocStack().map((d) => d.level)).toEqual(['context', 'container', 'component']);

		// jump back to the container
		const back = navigateUpToDoc(1);
		expect(back?.label).toBe('Agent Layer');
		expect(getC4Level()).toBe('container');
		expect(getDocStack()).toHaveLength(2);

		// back to context
		navigateUpToDoc(0);
		expect(getCurrentDocRef()).toBe(`${NS}/context.arch.json`);
		expect(getDocStack()).toHaveLength(1);
	});

	it('deeper-than-component documents stay at the component level', () => {
		enterDocNavigation('a', 'A');
		navigateToDoc('b', 'B'); // container
		navigateToDoc('c', 'C'); // component
		expect(navigateToDoc('d', 'D')).toBe('component'); // still component
	});

	it('resetC4State clears the trail', () => {
		enterDocNavigation('a', 'A');
		resetC4State();
		expect(isDocNavigation()).toBe(false);
		expect(getCurrentDocRef()).toBeNull();
	});
});

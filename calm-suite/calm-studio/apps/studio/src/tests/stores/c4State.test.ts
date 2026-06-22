// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
//
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, beforeEach } from 'vitest';
import {
	isC4Mode,
	getC4Level,
	getC4Trail,
	getCurrentFrame,
	getC4ReachableLevels,
	getActiveDocumentRef,
	getActiveNodeDrillId,
	enterC4,
	exitC4,
	drillIntoDocument,
	drillIntoNode,
	navigateUpTo,
	resetC4State,
} from '$lib/c4/c4State.svelte';

beforeEach(() => resetC4State());

describe('c4State — initial', () => {
	it('starts inactive with an empty trail', () => {
		expect(isC4Mode()).toBe(false);
		expect(getC4Level()).toBeNull();
		expect(getC4Trail()).toHaveLength(0);
		expect(getActiveDocumentRef()).toBeNull();
		expect(getActiveNodeDrillId()).toBeNull();
	});
});

describe('c4State — enter/exit', () => {
	it('enterC4 starts at the root document (Context, the editable model)', () => {
		enterC4('My System', 'context');
		expect(isC4Mode()).toBe(true);
		expect(getC4Level()).toBe('context');
		expect(getC4Trail()).toEqual([{ kind: 'document', ref: null, label: 'My System', level: 'context' }]);
		expect(getActiveDocumentRef()).toBeNull(); // root model, not a linked doc
		expect(getActiveNodeDrillId()).toBeNull();
	});
	it('exitC4 clears everything', () => {
		enterC4('X');
		drillIntoNode('n', 'N');
		exitC4();
		expect(isC4Mode()).toBe(false);
		expect(getC4Trail()).toHaveLength(0);
	});
});

describe('c4State — drilling documents', () => {
	beforeEach(() => enterC4('Root', 'context'));
	it('descends a level and becomes the active document', () => {
		expect(drillIntoDocument('ref-a', 'Agent Layer', 'container')).toBe('container');
		expect(getC4Level()).toBe('container');
		expect(getActiveDocumentRef()).toBe('ref-a');
		expect(getCurrentFrame()).toMatchObject({ kind: 'document', label: 'Agent Layer', level: 'container' });
	});
	it('rejects a cycle (document already in the trail), without mutating', () => {
		drillIntoDocument('ref-a', 'A', 'container');
		expect(drillIntoDocument('ref-a', 'A', 'component')).toBeNull();
		expect(getC4Trail()).toHaveLength(2);
	});
	it('depth-derives the level when not declared (deeper stays component)', () => {
		expect(drillIntoDocument('a', 'A')).toBe('container');
		expect(drillIntoDocument('b', 'B')).toBe('component');
		expect(drillIntoDocument('c', 'C')).toBe('component');
	});
});

describe('c4State — drilling nodes within a document', () => {
	beforeEach(() => enterC4('Root', 'context'));
	it('focuses a node within the active (root) document', () => {
		drillIntoNode('sys-1', 'System One');
		expect(getC4Level()).toBe('container');
		expect(getActiveNodeDrillId()).toBe('sys-1');
		expect(getActiveDocumentRef()).toBeNull();
	});
	it('a node drill nested under a loaded document targets that document', () => {
		drillIntoDocument('ref-a', 'A', 'container');
		drillIntoNode('comp-1', 'Component One');
		expect(getActiveDocumentRef()).toBe('ref-a');
		expect(getActiveNodeDrillId()).toBe('comp-1');
		expect(getC4Level()).toBe('component');
	});
	it('re-drilling the already-focused node is a no-op (no duplicate frame)', () => {
		drillIntoNode('sys-1', 'System One');
		drillIntoNode('sys-1', 'System One');
		expect(getC4Trail()).toHaveLength(2); // root + one node frame, not two
		expect(getActiveNodeDrillId()).toBe('sys-1');
	});
});

describe('c4State — mixed document + node trail', () => {
	it('navigateUpTo(0) returns to the root model from a doc→node trail', () => {
		enterC4('Root', 'context');
		drillIntoDocument('ref-a', 'A', 'container');
		drillIntoNode('comp-1', 'C');
		expect(getActiveDocumentRef()).toBe('ref-a');
		expect(getActiveNodeDrillId()).toBe('comp-1');
		navigateUpTo(0);
		expect(getActiveDocumentRef()).toBeNull();
		expect(getActiveNodeDrillId()).toBeNull();
		expect(getC4Level()).toBe('context');
	});
});

describe('c4State — navigateUpTo', () => {
	beforeEach(() => {
		enterC4('Root', 'context');
		drillIntoDocument('ref-a', 'A', 'container');
		drillIntoDocument('ref-b', 'B', 'component');
	});
	it('pops to a frame and updates the active document', () => {
		expect(navigateUpTo(1)).toMatchObject({ label: 'A', level: 'container' });
		expect(getC4Trail()).toHaveLength(2);
		expect(getActiveDocumentRef()).toBe('ref-a');
	});
	it('navigateUpTo(0) returns to the root model', () => {
		navigateUpTo(0);
		expect(getActiveDocumentRef()).toBeNull();
		expect(getC4Level()).toBe('context');
	});
	it('clamps a too-large index; rejects a negative one (use exitC4)', () => {
		expect(navigateUpTo(999)?.label).toBe('B');
		expect(getC4Trail()).toHaveLength(3);
		expect(navigateUpTo(-1)).toBeNull();
		expect(getC4Trail()).toHaveLength(3);
	});
});

describe('c4State — reachable levels', () => {
	it('reflects the levels present in the trail', () => {
		enterC4('Root', 'context');
		expect(getC4ReachableLevels()).toEqual(['context']);
		drillIntoDocument('a', 'A', 'container');
		expect(getC4ReachableLevels()).toEqual(['context', 'container']);
		drillIntoNode('n', 'N');
		expect(getC4ReachableLevels()).toEqual(['context', 'container', 'component']);
	});
	it('is empty when not in C4 mode', () => {
		expect(getC4ReachableLevels()).toEqual([]);
	});
});

describe('c4State — resetC4State', () => {
	it('clears everything', () => {
		enterC4('X', 'context');
		drillIntoNode('n', 'N');
		resetC4State();
		expect(isC4Mode()).toBe(false);
		expect(getC4Trail()).toHaveLength(0);
	});
});

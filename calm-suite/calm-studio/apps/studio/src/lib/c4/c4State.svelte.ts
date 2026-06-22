// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
//
// SPDX-License-Identifier: Apache-2.0

/**
 * c4State.svelte.ts — C4 view state as a single drill trail.
 *
 * C4 navigation is one progressive zoom. The `trail` is an ordered list of
 * frames; `trail[0]` is the root (Context). Each subsequent frame is one drill
 * deeper, and a frame is either:
 *   - a **document** (the user drilled a node whose details.detailed-architecture
 *     links to another CALM document — we loaded it), or
 *   - a **node** (the user drilled a node with composed-of children — we focus
 *     those children within the current document).
 * Both are "going deeper"; the UI presents them identically. The current C4
 * level is the top frame's level (a document's declared metadata.c4-level, else
 * depth-derived). No node-type filtering — there is one model.
 *
 * Module-level $state runes; no imports from .svelte files.
 */

import type { C4Level } from './c4Filter';

// ─── Types ───────────────────────────────────────────────────────────────────

export type C4Frame =
	| { kind: 'document'; ref: string | null; label: string; level: C4Level }
	| { kind: 'node'; nodeId: string; label: string; level: C4Level };

const LEVELS: C4Level[] = ['context', 'container', 'component'];
const levelForDepth = (depth: number): C4Level => LEVELS[Math.min(depth, LEVELS.length - 1)]!;

// ─── Module-level state ───────────────────────────────────────────────────────

/** Whether C4 view mode is active. */
let active = $state(false);

/** The drill trail. trail[0] is the root document (Context); each entry is one level deeper. */
let trail = $state<C4Frame[]>([]);

// ─── Getters ─────────────────────────────────────────────────────────────────

/** True when the C4 view is active (vs. normal editing). */
export function isC4Mode(): boolean {
	return active;
}

/** The full drill trail (for the breadcrumb). */
export function getC4Trail(): C4Frame[] {
	return trail;
}

/** The current C4 level (the top frame's), or null if not in C4 mode. */
export function getC4Level(): C4Level | null {
	return active && trail.length > 0 ? trail[trail.length - 1]!.level : null;
}

/** The top frame, or null. */
export function getCurrentFrame(): C4Frame | null {
	return trail.length > 0 ? trail[trail.length - 1]! : null;
}

/** The C4 levels reachable in the current trail (for enabling/disabling level buttons). */
export function getC4ReachableLevels(): C4Level[] {
	return active ? trail.map((f) => f.level) : [];
}

/**
 * The ref of the document currently in view — the deepest 'document' frame.
 * `null` means the root document (the editable model itself).
 */
export function getActiveDocumentRef(): string | null {
	for (let i = trail.length - 1; i >= 0; i--) {
		if (trail[i]!.kind === 'document') return (trail[i] as { ref: string | null }).ref;
	}
	return null;
}

/**
 * The node we're focused into within the active document (the deepest 'node'
 * frame above the active document), or `null` for the document's top level.
 */
export function getActiveNodeDrillId(): string | null {
	for (let i = trail.length - 1; i >= 0; i--) {
		const f = trail[i]!;
		if (f.kind === 'node') return f.nodeId;
		if (f.kind === 'document') return null;
	}
	return null;
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/** Enter the C4 view at the root (Context) of the loaded document. */
export function enterC4(rootLabel: string, rootLevel: C4Level = 'context'): void {
	active = true;
	trail = [{ kind: 'document', ref: null, label: rootLabel, level: rootLevel }];
}

/** Exit the C4 view, back to normal editing. */
export function exitC4(): void {
	active = false;
	trail = [];
}

/**
 * Drill into a node's linked document (details.detailed-architecture). Prefers
 * the document's declared level, else depth-derived. Returns the level, or
 * **null if it would form a cycle** (that document is already in the trail).
 */
export function drillIntoDocument(ref: string, label: string, level?: C4Level): C4Level | null {
	if (trail.some((f) => f.kind === 'document' && f.ref === ref)) return null; // cycle
	const lvl = level ?? levelForDepth(trail.length);
	trail = [...trail, { kind: 'document', ref, label, level: lvl }];
	return lvl;
}

/** Drill into a node's composed-of children within the current document. */
export function drillIntoNode(nodeId: string, label: string): C4Level {
	// A node is the boundary of its own subtree — re-drilling it is a no-op.
	const top = trail[trail.length - 1];
	if (top && top.kind === 'node' && top.nodeId === nodeId) return top.level;
	const lvl = levelForDepth(trail.length);
	trail = [...trail, { kind: 'node', nodeId, label, level: lvl }];
	return lvl;
}

/**
 * Navigate up to the frame at `index` (inclusive). Returns the new top frame, or
 * null. Valid range is [0, trail.length - 1]; a negative index is a no-op (use
 * exitC4 to leave), a too-large index clamps to the current top.
 */
export function navigateUpTo(index: number): C4Frame | null {
	if (index < 0) return null;
	const clamped = Math.min(index, trail.length - 1);
	trail = trail.slice(0, clamped + 1);
	return trail[trail.length - 1] ?? null;
}

// ─── Test utilities ───────────────────────────────────────────────────────────

/** Reset C4 state to initial values (use in tests' beforeEach). */
export function resetC4State(): void {
	active = false;
	trail = [];
}

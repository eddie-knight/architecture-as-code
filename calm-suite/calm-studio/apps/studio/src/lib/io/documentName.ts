// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
//
// SPDX-License-Identifier: Apache-2.0

/**
 * documentName.ts — persist the document's display name inside CALM `metadata`.
 *
 * CALM 1.2 has no top-level name/title for an architecture; `metadata` (a oneOf of
 * an object, or an array of objects) is the only canonical free-form document-level
 * slot. Storing the name there lets the title survive content-only round trips
 * (paste, templates, CALM Hub) — not just the OS filename.
 *
 * Both metadata shapes are supported on read; on write we preserve the existing
 * shape and any other metadata keys/entries.
 */

import type { CalmArchitecture } from '@calmstudio/calm-core';

const NAME_KEY = 'name';

function hasNameKey(entry: unknown): entry is Record<string, unknown> {
	return !!entry && typeof entry === 'object' && NAME_KEY in (entry as object);
}

/** Read the persisted document name from CALM metadata (object or array form). */
export function readDocumentName(arch: Pick<CalmArchitecture, 'metadata'>): string | null {
	const meta = arch.metadata as unknown;
	const entries = Array.isArray(meta) ? meta : meta ? [meta] : [];
	for (const entry of entries) {
		if (hasNameKey(entry)) {
			const value = entry[NAME_KEY];
			if (typeof value === 'string' && value.trim()) return value.trim();
		}
	}
	return null;
}

/**
 * Return a metadata value with the document name set (or removed when null/blank),
 * preserving the existing shape and any other metadata keys/entries. Returns
 * `undefined` when the result would be empty (so the caller can drop the key).
 */
export function writeDocumentName(meta: unknown, name: string | null): unknown {
	const value = name?.trim() ? name.trim() : null;
	if (Array.isArray(meta)) {
		const rest = meta.filter((e) => !hasNameKey(e));
		if (!value) return rest.length ? rest : undefined;
		return [{ [NAME_KEY]: value }, ...rest];
	}
	const obj: Record<string, unknown> = meta && typeof meta === 'object' ? { ...(meta as object) } : {};
	if (value) obj[NAME_KEY] = value;
	else delete obj[NAME_KEY];
	return Object.keys(obj).length ? obj : undefined;
}

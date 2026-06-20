// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
//
// SPDX-License-Identifier: Apache-2.0

/**
 * gemaraCatalogs.ts — retrieve + parse Gemara control catalogs for the
 * "Bind from grc.store" flow, with a small in-memory cache so re-binding the
 * same catalog doesn't refetch.
 *
 * Two entry points:
 *   - loadFromRef:   fetch a catalog version from the grc.store hub + parse.
 *   - loadFromPaste: parse a pasted catalog (the hub-down / CORS fallback).
 *
 * No Svelte reactivity here (plain module): callers own their UI loading/error
 * state. There is NO provenance verification — see hub.ts.
 */

import {
	catalogVersionUrl,
	getCatalogVersion,
	parseControlCatalog,
	GemaraParseError,
	type GemaraCatalogRef,
	type GemaraControlCatalog,
	type HubClientOptions
} from '@calmstudio/calm-core';
import { parse as parseYaml } from 'yaml';

export interface LoadedCatalog {
	ref: GemaraCatalogRef;
	catalog: GemaraControlCatalog;
}

type RefCoords = Pick<GemaraCatalogRef, 'namespace' | 'catalogId' | 'version'>;

const cache = new Map<string, LoadedCatalog>();

function readEnv(key: string): string | undefined {
	const env = import.meta.env as unknown as Record<string, string | undefined>;
	return env[key];
}

/**
 * Hub client used for fetching. In dev this is the same-origin `/grc-hub` proxy
 * path (VITE_GRC_HUB_URL) so the browser dodges the hub's missing CORS; in prod
 * it's unset and the client falls back to its default (https://hub.grc.store).
 */
function fetchClient(): HubClientOptions | undefined {
	const baseUrl = readEnv('VITE_GRC_HUB_URL');
	return baseUrl ? { baseUrl } : undefined;
}

/**
 * Base used for the persisted provenance citation (the relative proxy path is
 * not portable). Prefers VITE_GRC_HUB_PUBLIC_URL, else the fetch base when it's
 * absolute, else the client default.
 */
function citationClient(): HubClientOptions | undefined {
	const pub = readEnv('VITE_GRC_HUB_PUBLIC_URL');
	if (pub) return { baseUrl: pub };
	const fetchBase = readEnv('VITE_GRC_HUB_URL');
	return fetchBase && /^https?:\/\//.test(fetchBase) ? { baseUrl: fetchBase } : undefined;
}

function refKey(ref: RefCoords): string {
	return `${ref.namespace}/${ref.catalogId}@${ref.version}`;
}

export function getCachedCatalog(ref: RefCoords): LoadedCatalog | undefined {
	return cache.get(refKey(ref));
}

export function clearCatalogCache(): void {
	cache.clear();
}

/** Fetch + parse a catalog version from the grc.store hub (cached). */
export async function loadFromRef(
	ref: RefCoords,
	client: HubClientOptions | undefined = fetchClient()
): Promise<LoadedCatalog> {
	const key = refKey(ref);
	const hit = cache.get(key);
	if (hit) return hit;

	const { body, manifestDigest } = await getCatalogVersion(
		ref.namespace,
		ref.catalogId,
		ref.version,
		client
	);
	const catalog = parseControlCatalog(body);
	const fullRef: GemaraCatalogRef = {
		namespace: ref.namespace,
		catalogId: ref.catalogId,
		version: ref.version,
		hubUrl: catalogVersionUrl(ref.namespace, ref.catalogId, ref.version, citationClient()),
		...(manifestDigest ? { manifestDigest } : {})
	};
	const loaded: LoadedCatalog = { ref: fullRef, catalog };
	cache.set(key, loaded);
	return loaded;
}

/**
 * Parse a pasted catalog (JSON). Coordinates are taken from a hint where given,
 * else derived from the catalog's own metadata. Used when the hub is
 * unavailable or cross-origin reads are blocked.
 */
export function loadFromPaste(
	text: string,
	refHint: Partial<RefCoords> = {}
): LoadedCatalog {
	// Gemara catalogs are YAML by default (e.g. from `grcli unpack`); the hub
	// serves JSON. YAML is a JSON superset, so parsing as YAML accepts both.
	let doc: unknown;
	try {
		doc = parseYaml(text);
	} catch (e) {
		throw new GemaraParseError(
			'Could not parse catalog as YAML or JSON: ' + (e instanceof Error ? e.message : String(e))
		);
	}
	const catalog = parseControlCatalog(doc);
	const ref: GemaraCatalogRef = {
		namespace: refHint.namespace ?? 'pasted',
		catalogId: refHint.catalogId ?? catalog.metadata.id ?? 'catalog',
		version: refHint.version ?? catalog.metadata.version ?? '0.0.0'
	};
	const loaded: LoadedCatalog = { ref, catalog };
	cache.set(refKey(ref), loaded);
	return loaded;
}

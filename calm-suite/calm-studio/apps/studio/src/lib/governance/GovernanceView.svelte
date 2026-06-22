<!-- SPDX-FileCopyrightText: 2026 CalmStudio Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<!--
  GovernanceView.svelte — the connected AIGF↔CCC governance panel for a node.
  Shows incorporated guidance (recommended-first for the node-type), and under
  each guideline the CCC controls that satisfy it (canonical control.guidelines
  link) with their assessment-requirements. "Attest implemented" writes a CALM
  controls entry on the node.
-->
<script lang="ts">
	import {
		attestControlOnNode,
		unattestControlOnNode,
		isControlAttestedOnNode,
		upsertDecorator,
		getModel,
	} from '$lib/stores/calmModel.svelte';
	import {
		aigfGuidanceProvider,
		buildGemaraDecorator,
		GEMARA_ARCHITECTURE_SCOPE,
	} from '@calmstudio/calm-core';
	import CatalogAttachSection from '$lib/properties/CatalogAttachSection.svelte';
	import { loadGovernance } from './loadGovernance';
	import type { GovernanceControl, GovernanceView } from './governanceModel';

	/** Default CCC control catalog applied alongside AIGF guidance (the MARefArch). */
	const DEFAULT_CONTROL_CATALOG = {
		namespace: 'finos-ccc',
		catalogId: 'ccc.marefarc.cn',
		version: 'v2026.06-rc1',
		hubUrl: 'https://hub.grc.store',
	};

	let {
		elementId,
		nodeType,
		onmutate,
	}: {
		elementId: string;
		nodeType: string | null;
		onmutate?: () => void;
	} = $props();

	let view = $state<GovernanceView | null>(null);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let expanded = $state<Set<string>>(new Set());
	let reqToken = 0;

	$effect(() => {
		const eid = elementId;
		const nt = nodeType;
		void getModel().decorators; // re-load when incorporated catalogs change
		const token = ++reqToken;
		loading = true;
		error = null;
		loadGovernance(eid, nt)
			.then((v) => {
				if (token === reqToken) view = v;
			})
			.catch((e) => {
				if (token === reqToken) error = e instanceof Error ? e.message : String(e);
			})
			.finally(() => {
				if (token === reqToken) loading = false;
			});
	});

	function applyDefaultGovernance() {
		upsertDecorator(
			buildGemaraDecorator({
				artifact: 'guidance',
				kind: 'catalog',
				catalogRef: aigfGuidanceProvider.catalogRef,
				appliesTo: [GEMARA_ARCHITECTURE_SCOPE],
			}),
		);
		upsertDecorator(
			buildGemaraDecorator({
				artifact: 'requirements',
				kind: 'catalog',
				catalogRef: DEFAULT_CONTROL_CATALOG,
				appliesTo: [GEMARA_ARCHITECTURE_SCOPE],
			}),
		);
		onmutate?.();
	}

	function toggle(id: string) {
		const next = new Set(expanded);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		expanded = next;
	}

	function toggleAttest(gc: GovernanceControl, guidelineId: string) {
		const id = gc.control.id;
		if (isControlAttestedOnNode(elementId, id)) {
			unattestControlOnNode(elementId, id);
		} else {
			attestControlOnNode(elementId, {
				controlId: id,
				guidelineId,
				requirementUrl: gc.citationUrl ?? `grc.store:${gc.catalogId}`,
				...(gc.control.title ? { name: gc.control.title } : {}),
			});
		}
		onmutate?.();
	}
</script>

<div class="gov">
	{#if loading && !view}
		<p class="hint">Loading governance…</p>
	{:else if error}
		<p class="err" role="alert">{error}</p>
	{:else if !view || view.guidelines.length === 0}
		<p class="hint">
			Connect this architecture to FINOS governance: AIGF guidance and the CCC controls that
			satisfy it, joined automatically.
		</p>
		<button class="apply" onclick={applyDefaultGovernance}>Apply governance (AIGF + CCC MARefArch)</button>
	{:else}
		<div class="coverage">
			<span class="cov-num">{view.coverage.withControls}/{view.coverage.total}</span>
			<span class="cov-label">guidelines with controls</span>
		</div>

		<div class="g-list">
			{#each view.guidelines as g (g.guideline.id)}
				<div class="g-item">
					<button class="g-head" onclick={() => toggle(g.guideline.id)} aria-expanded={expanded.has(g.guideline.id)}>
						<span class="chevron" class:open={expanded.has(g.guideline.id)}>▸</span>
						<span class="g-title">{g.guideline.title ?? g.guideline.id}</span>
						{#if g.recommended}<span class="rec">recommended</span>{/if}
						<span class="g-count">{g.controls.length}</span>
					</button>
					{#if expanded.has(g.guideline.id)}
						<div class="g-body">
							<div class="g-id">{g.guideline.id}{g.guideline.objective ? ` — ${g.guideline.objective}` : ''}</div>
							{#if g.controls.length === 0}
								<p class="hint sm">No incorporated control satisfies this guideline yet.</p>
							{:else}
								{#each g.controls as gc (gc.catalogId + gc.control.id)}
									<div class="ctrl">
										<div class="ctrl-head">
											<span class="ctrl-id">{gc.control.id}</span>
											{#if gc.control.title}<span class="ctrl-title">{gc.control.title}</span>{/if}
											<button
												class="attest"
												class:on={isControlAttestedOnNode(elementId, gc.control.id)}
												onclick={() => toggleAttest(gc, g.guideline.id)}
											>
												{isControlAttestedOnNode(elementId, gc.control.id) ? '✓ Attested' : 'Mark implemented'}
											</button>
										</div>
										{#if gc.control.assessmentRequirements?.length}
											<ul class="ars">
												{#each gc.control.assessmentRequirements as ar (ar.id)}
													<li><span class="ar-id">{ar.id}</span> {ar.text ?? ''}</li>
												{/each}
											</ul>
										{/if}
									</div>
								{/each}
							{/if}
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}

	{#if elementId && elementId !== '@architecture'}
		<div class="attach-footer">
			<CatalogAttachSection {elementId} artifact="requirements" label="control catalog for this node" {onmutate} />
		</div>
	{/if}
</div>

<style>
	.attach-footer {
		margin-top: 4px;
		border-top: 1px solid var(--color-border, #e2e8f0);
	}
	:global(.dark) .attach-footer {
		border-color: #1e293b;
	}
	.gov {
		padding: 10px 12px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.hint {
		font-size: 12px;
		color: var(--color-text-secondary, #64748b);
		margin: 0;
		line-height: 1.5;
	}
	.hint.sm {
		font-size: 11px;
		font-style: italic;
	}
	.err {
		font-size: 12px;
		color: #ef4444;
		margin: 0;
	}
	.apply {
		align-self: flex-start;
		font-size: 12px;
		font-weight: 600;
		padding: 6px 12px;
		border-radius: 6px;
		border: none;
		background: var(--color-accent, #6366f1);
		color: #fff;
		cursor: pointer;
	}
	.apply:hover {
		filter: brightness(1.05);
	}
	.coverage {
		display: flex;
		align-items: baseline;
		gap: 6px;
		padding-bottom: 4px;
		border-bottom: 1px solid var(--color-border, #e2e8f0);
	}
	.cov-num {
		font-size: 16px;
		font-weight: 700;
		color: var(--color-accent, #6366f1);
	}
	.cov-label {
		font-size: 11px;
		color: var(--color-text-tertiary, #94a3b8);
	}
	.g-list {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.g-item {
		border: 1px solid var(--color-border, #e2e8f0);
		border-radius: 6px;
		overflow: hidden;
	}
	:global(.dark) .g-item {
		border-color: #334155;
	}
	.g-head {
		display: flex;
		align-items: center;
		gap: 6px;
		width: 100%;
		padding: 7px 8px;
		background: var(--color-surface-secondary, #f8fafc);
		border: none;
		cursor: pointer;
		text-align: left;
	}
	:global(.dark) .g-head {
		background: #0f1320;
	}
	.chevron {
		color: var(--color-text-tertiary, #94a3b8);
		transition: transform 0.15s;
		font-size: 10px;
	}
	.chevron.open {
		transform: rotate(90deg);
	}
	.g-title {
		flex: 1;
		font-size: 12px;
		font-weight: 600;
		color: var(--color-text-primary, #1e293b);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	:global(.dark) .g-title {
		color: #e2e8f0;
	}
	.rec {
		font-size: 9px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: #6366f1;
		background: rgba(99, 102, 241, 0.12);
		padding: 1px 5px;
		border-radius: 4px;
	}
	.g-count {
		min-width: 18px;
		height: 18px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 10px;
		font-weight: 600;
		border-radius: 9px;
		background: var(--color-surface, #fff);
		color: var(--color-text-secondary, #64748b);
		border: 1px solid var(--color-border, #e2e8f0);
	}
	.g-body {
		padding: 8px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		background: var(--color-surface, #fff);
	}
	:global(.dark) .g-body {
		background: #111827;
	}
	.g-id {
		font-size: 10px;
		color: var(--color-text-tertiary, #94a3b8);
		line-height: 1.4;
	}
	.ctrl {
		border-left: 2px solid var(--color-border, #e2e8f0);
		padding-left: 8px;
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.ctrl-head {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.ctrl-id {
		font-family: var(--font-mono, monospace);
		font-size: 11px;
		font-weight: 600;
		color: var(--color-text-primary, #1e293b);
	}
	:global(.dark) .ctrl-id {
		color: #e2e8f0;
	}
	.ctrl-title {
		flex: 1;
		font-size: 11px;
		color: var(--color-text-secondary, #64748b);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.attest {
		flex-shrink: 0;
		font-size: 10px;
		font-weight: 600;
		padding: 2px 8px;
		border-radius: 5px;
		border: 1px solid var(--color-accent, #6366f1);
		background: none;
		color: var(--color-accent, #6366f1);
		cursor: pointer;
	}
	.attest.on {
		background: #16a34a;
		border-color: #16a34a;
		color: #fff;
	}
	.ars {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.ars li {
		font-size: 10px;
		color: var(--color-text-secondary, #64748b);
		line-height: 1.4;
	}
	.ar-id {
		font-family: var(--font-mono, monospace);
		font-weight: 600;
		color: var(--color-text-tertiary, #94a3b8);
	}
</style>

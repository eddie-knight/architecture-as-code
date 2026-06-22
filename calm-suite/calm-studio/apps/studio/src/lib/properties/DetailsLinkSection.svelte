<!-- SPDX-FileCopyrightText: 2026 CalmStudio Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<!--
  DetailsLinkSection.svelte — authors a node's CALM `details` link (the C4
  cross-document zoom): `detailed-architecture` (the document this node opens
  into) and `required-pattern` (the pattern that document must conform to). This
  is how a user crafts the tiers one at a time and links them under the hood —
  the values are written straight into the CALM JSON and survive round-trips.
-->
<script lang="ts">
	import type { Node } from '@xyflow/svelte';
	import { updateNodeProperty } from '$lib/stores/calmModel.svelte';

	let {
		node,
		onmutate,
	}: {
		node: Node;
		onmutate?: () => void;
	} = $props();

	let detailedArch = $state('');
	let requiredPattern = $state('');
	let expanded = $state(false);

	// Sync from the selected node (only on selection change, so typing isn't clobbered).
	$effect(() => {
		const _id = node.id; // reactive dependency on selection
		void _id;
		const d = (node.data?.details ?? {}) as Record<string, string>;
		detailedArch = d['detailed-architecture'] ?? '';
		requiredPattern = d['required-pattern'] ?? '';
		if (d['detailed-architecture'] || d['required-pattern']) expanded = true;
	});

	const linked = $derived(detailedArch.trim().length > 0);

	function commit() {
		const calmId = String(node.data?.calmId ?? node.id);
		const da = detailedArch.trim();
		const rp = requiredPattern.trim();
		const next: Record<string, string> = {
			...(da ? { 'detailed-architecture': da } : {}),
			...(rp ? { 'required-pattern': rp } : {}),
		};
		updateNodeProperty(calmId, 'details', Object.keys(next).length > 0 ? next : undefined);
		onmutate?.();
	}
</script>

<div class="section">
	<button type="button" class="section-toggle" onclick={() => (expanded = !expanded)} aria-expanded={expanded}>
		<span class="chevron" class:open={expanded}>
			<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
				<path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</span>
		<span class="section-label">Detailed architecture (C4)</span>
		{#if linked}<span class="dot" title="Linked to a detailed document" aria-label="linked"></span>{/if}
	</button>

	{#if expanded}
		<div class="section-body">
			<p class="hint">
				Link this node to the document that elaborates it. The linked document's root node
				should reuse this node's id.
			</p>
			<label class="field">
				<span class="field-label">Detailed architecture</span>
				<input
					type="text"
					bind:value={detailedArch}
					onchange={commit}
					onblur={commit}
					placeholder="https://… or path to the detailed CALM document"
					spellcheck="false"
				/>
			</label>
			<label class="field">
				<span class="field-label">Required pattern</span>
				<input
					type="text"
					bind:value={requiredPattern}
					onchange={commit}
					onblur={commit}
					placeholder="https://… or path to the pattern it must conform to"
					spellcheck="false"
				/>
			</label>
		</div>
	{/if}
</div>

<style>
	.section {
		border-top: 1px solid var(--color-border, #e2e8f0);
	}
	:global(.dark) .section {
		border-color: #1e293b;
	}
	.section-toggle {
		display: flex;
		align-items: center;
		gap: 6px;
		width: 100%;
		padding: 10px 12px 8px;
		background: none;
		border: none;
		cursor: pointer;
		text-align: left;
	}
	.section-toggle:hover {
		background: var(--color-surface-secondary, #f8fafc);
	}
	:global(.dark) .section-toggle:hover {
		background: #0f172a;
	}
	.chevron {
		display: flex;
		align-items: center;
		color: var(--color-text-tertiary, #94a3b8);
		transition: transform 0.15s;
	}
	.chevron.open {
		transform: rotate(90deg);
	}
	.section-label {
		font-size: 11px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--color-text-secondary, #64748b);
		flex: 1;
	}
	:global(.dark) .section-label {
		color: #94a3b8;
	}
	.dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: #6366f1;
	}
	.section-body {
		padding: 4px 12px 12px;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.hint {
		font-size: 11px;
		color: var(--color-text-tertiary, #94a3b8);
		margin: 0;
		line-height: 1.5;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 3px;
	}
	.field-label {
		font-size: 11px;
		font-weight: 600;
		color: var(--color-text-secondary, #64748b);
	}
	.field input {
		width: 100%;
		box-sizing: border-box;
		padding: 5px 8px;
		font-size: 12px;
		font-family: var(--font-mono, monospace);
		border: 1px solid var(--color-border, #e2e8f0);
		border-radius: 5px;
		background: var(--color-surface, #fff);
		color: var(--color-text-primary, #1e293b);
	}
	:global(.dark) .field input {
		background: #0f1320;
		border-color: #334155;
		color: #e2e8f0;
	}
	.field input:focus {
		outline: 2px solid var(--color-accent, #6366f1);
		outline-offset: -1px;
	}
</style>

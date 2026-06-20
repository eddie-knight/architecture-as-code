<!-- SPDX-FileCopyrightText: 2026 CalmStudio Contributors -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

<!--
  GemaraSections.svelte — the governance area of the inspector for an element
  (a node, a relationship, or the whole architecture). Three foldable sections:
    - Requirements: attached Gemara control catalogs
    - Guidance:     attached Gemara guidance catalogs
    - Decorators:   free-form CALM decorators
-->
<script lang="ts">
	import CatalogAttachSection from './CatalogAttachSection.svelte';
	import DecoratorSection from './DecoratorSection.svelte';

	let {
		elementId,
		onmutate,
	}: {
		elementId: string;
		onmutate?: () => void;
	} = $props();
</script>

<CatalogAttachSection {elementId} artifact="requirements" label="Requirements" {onmutate} />
<CatalogAttachSection {elementId} artifact="guidance" label="Guidance" {onmutate} />
<DecoratorSection {elementId} {onmutate} />

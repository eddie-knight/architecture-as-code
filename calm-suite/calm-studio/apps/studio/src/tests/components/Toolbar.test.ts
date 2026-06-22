// SPDX-FileCopyrightText: 2026 CalmStudio Contributors
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Toolbar from '$lib/toolbar/Toolbar.svelte';
import { resetModel } from '$lib/stores/calmModel.svelte';

// ─── Fixtures: create required callback props ─────────────────────────────────

function makeToolbarProps(overrides?: Record<string, unknown>) {
	return {
		onopen: vi.fn(),
		onsave: vi.fn(),
		onsaveas: vi.fn(),
		onnew: vi.fn(),
		onvalidate: vi.fn(),
		onexportcalm: vi.fn(),
		onexportsvg: vi.fn(),
		onexportpng: vi.fn(),
		onexportcalmscript: vi.fn(),
		...overrides,
	};
}

beforeEach(() => {
	resetModel();
});

describe('Toolbar — core buttons rendered', () => {
	it('renders New button with accessible name (a11y)', () => {
		const { getByRole } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByRole('button', { name: /new diagram/i })).toBeTruthy();
	});

	it('renders Open button with accessible name (a11y)', () => {
		const { getByRole } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByRole('button', { name: /open.*CALM JSON/i })).toBeTruthy();
	});

	it('renders Save button with accessible name (a11y)', () => {
		const { getByRole } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByRole('button', { name: /save diagram/i })).toBeTruthy();
	});

	it('renders Validate button with accessible name (a11y)', () => {
		const { getByRole } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByRole('button', { name: /validate CALM diagram/i })).toBeTruthy();
	});

	it('renders Export dropdown toggle button (a11y)', () => {
		const { getByRole } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByRole('button', { name: /export diagram/i })).toBeTruthy();
	});

	it('renders Demos dropdown button (a11y)', () => {
		const { getByRole } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByRole('button', { name: /load demo architecture/i })).toBeTruthy();
	});

	it('renders CalmStudio app name', () => {
		const { getByText } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByText('CalmStudio')).toBeTruthy();
	});

	it('renders C4 view selector buttons (All, Context, Container, Component)', () => {
		const { getAllByRole } = render(Toolbar, { props: makeToolbarProps() });
		// C4 buttons are plain buttons with no aria-label; find by role + text
		const allBtns = getAllByRole('button');
		const btnTexts = allBtns.map((b) => b.textContent?.trim());
		expect(btnTexts).toContain('All');
		expect(btnTexts).toContain('Context');
		expect(btnTexts).toContain('Container');
		expect(btnTexts).toContain('Component');
	});
});

describe('Toolbar — button callbacks', () => {
	it('calls onnew when New button is clicked', async () => {
		const onnew = vi.fn();
		const { getByRole } = render(Toolbar, { props: makeToolbarProps({ onnew }) });
		await fireEvent.click(getByRole('button', { name: /new diagram/i }));
		expect(onnew).toHaveBeenCalledOnce();
	});

	it('calls onopen when Open button is clicked', async () => {
		const onopen = vi.fn();
		const { getByRole } = render(Toolbar, { props: makeToolbarProps({ onopen }) });
		await fireEvent.click(getByRole('button', { name: /open.*CALM JSON/i }));
		expect(onopen).toHaveBeenCalledOnce();
	});

	it('calls onsave when Save button is clicked', async () => {
		const onsave = vi.fn();
		const { getByRole } = render(Toolbar, { props: makeToolbarProps({ onsave }) });
		await fireEvent.click(getByRole('button', { name: /save diagram/i }));
		expect(onsave).toHaveBeenCalledOnce();
	});

	it('calls onvalidate when Validate button is clicked', async () => {
		const onvalidate = vi.fn();
		const { getByRole } = render(Toolbar, { props: makeToolbarProps({ onvalidate }) });
		await fireEvent.click(getByRole('button', { name: /validate CALM diagram/i }));
		expect(onvalidate).toHaveBeenCalledOnce();
	});

	it('calls ontemplates when Templates button is clicked', async () => {
		const ontemplates = vi.fn();
		const { getByRole } = render(Toolbar, {
			props: makeToolbarProps({ ontemplates }),
		});
		await fireEvent.click(getByRole('button', { name: /open template picker/i }));
		expect(ontemplates).toHaveBeenCalledOnce();
	});
});

describe('Toolbar — Scaler.toml export button', () => {
	it('does NOT render Scaler.toml export button when showScalerTomlExport is false', async () => {
		const { getByRole, queryByText } = render(Toolbar, {
			props: makeToolbarProps({ showScalerTomlExport: false }),
		});
		// Open export menu first
		await fireEvent.click(getByRole('button', { name: /export diagram/i }));
		expect(queryByText('Scaler.toml (OpenGRIS)')).toBeNull();
	});

	it('renders Scaler.toml export button when showScalerTomlExport is true', async () => {
		const { getByRole, getByText } = render(Toolbar, {
			props: makeToolbarProps({ showScalerTomlExport: true, onexportscalertoml: vi.fn() }),
		});
		// Open export menu first
		await fireEvent.click(getByRole('button', { name: /export diagram/i }));
		expect(getByText('Scaler.toml (OpenGRIS)')).toBeTruthy();
	});

	it('calls onexportscalertoml when Scaler.toml button is clicked', async () => {
		const onexportscalertoml = vi.fn();
		const { getByRole, getByText } = render(Toolbar, {
			props: makeToolbarProps({ showScalerTomlExport: true, onexportscalertoml }),
		});
		await fireEvent.click(getByRole('button', { name: /export diagram/i }));
		await fireEvent.click(getByText('Scaler.toml (OpenGRIS)'));
		expect(onexportscalertoml).toHaveBeenCalledOnce();
	});
});

describe('Toolbar — filename display', () => {
	it('shows "Untitled" when no filename is provided', () => {
		const { getByText } = render(Toolbar, { props: makeToolbarProps() });
		expect(getByText('Untitled')).toBeTruthy();
	});

	it('shows filename when filename prop is provided', () => {
		const { getByText } = render(Toolbar, {
			props: makeToolbarProps({ filename: 'my-architecture.calm.json' }),
		});
		expect(getByText('my-architecture.calm.json')).toBeTruthy();
	});

	it('shows dirty indicator when isDirty=true', () => {
		const { container } = render(Toolbar, {
			props: makeToolbarProps({ isDirty: true }),
		});
		// dirty-dot has aria-label "Unsaved changes"
		const dirtyDot = container.querySelector('[aria-label="Unsaved changes"]');
		expect(dirtyDot).toBeTruthy();
	});
});

describe('Toolbar — C4 series (linked-document) mode', () => {
	const btn = (utils: { getByRole: (r: string, o: { name: string }) => HTMLElement }, name: string) =>
		utils.getByRole('button', { name }) as HTMLButtonElement;

	it('disables levels not reachable in the trail; keeps "All" (exit) enabled', () => {
		const utils = render(Toolbar, {
			props: makeToolbarProps({ c4Level: 'context', c4SeriesMode: true, c4ReachableLevels: ['context'] }),
		});
		expect(btn(utils, 'Context').disabled).toBe(false);
		expect(btn(utils, 'Container').disabled).toBe(true);
		expect(btn(utils, 'Component').disabled).toBe(true);
		expect(btn(utils, 'All').disabled).toBe(false);
	});

	it('enables levels present in the trail + labels the group for doc navigation', () => {
		const utils = render(Toolbar, {
			props: makeToolbarProps({ c4Level: 'container', c4SeriesMode: true, c4ReachableLevels: ['context', 'container'] }),
		});
		expect(btn(utils, 'Container').disabled).toBe(false);
		expect(btn(utils, 'Component').disabled).toBe(true);
		expect(utils.getByRole('group', { name: /linked document navigation/i })).toBeTruthy();
	});

	it('leaves all levels enabled when not in series mode', () => {
		const utils = render(Toolbar, { props: makeToolbarProps({ c4SeriesMode: false }) });
		expect(btn(utils, 'Component').disabled).toBe(false);
		expect(utils.getByRole('group', { name: /c4 view level/i })).toBeTruthy();
	});
});

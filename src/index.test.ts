import postcss from 'postcss';
import tailwind, {type Config} from 'tailwindcss';
import zag from './index.js';

const WHITESPACE_REGEX = /[\t\n\r\s]+/g;
const WHITESPACE = ' ';

async function generateCss(candidate: string, prefix?: string) {
	const config: Config = {
		content: [{raw: `<div class="${candidate}"></div>`}],
		plugins: [prefix ? zag({prefix}) : zag],
	};
	const processor = postcss([tailwind(config)]);
	const result = await processor.process('@tailwind utilities', {from: ''});

	return result.css;
}

describe('plugin is working', () => {
	it('generates css', async () => {
		const css = await generateCss('ui-open:block');

		expect(css.replace(WHITESPACE_REGEX, WHITESPACE)).toBe(
			'.ui-open\\:block[data-state="open"] { display: block }',
		);
	});

	it('generates "not" css', async () => {
		const css = await generateCss('ui-not-open:block');

		expect(css.replace(WHITESPACE_REGEX, WHITESPACE)).toBe(
			'.ui-not-open\\:block:not([data-state="open"]) { display: block }',
		);
	});

	it('generates "group" css', async () => {
		const css = await generateCss('ui-group-open:block');

		expect(css.replace(WHITESPACE_REGEX, WHITESPACE)).toBe(
			'.group[data-state="open"] .ui-group-open\\:block { display: block }',
		);
	});

	it('generates "peer" css', async () => {
		const css = await generateCss('ui-peer-open:block');

		expect(css.replace(WHITESPACE_REGEX, WHITESPACE)).toBe(
			'.peer[data-state="open"] ~ .ui-peer-open\\:block { display: block }',
		);
	});

	test('custom prefix', async () => {
		const css = await generateCss('x-open:block', 'x');

		expect(css.replace(WHITESPACE_REGEX, WHITESPACE)).toBe(
			'.x-open\\:block[data-state="open"] { display: block }',
		);
	});
});

// Zag 1.49.0: drawer, image cropper, floating panel, date input, and shared utilities.
describe('current Zag attributes', () => {
	const flags = [
		'autofocus',
		'behind',
		'editable',
		'filled',
		'fixed',
		'flip-horizontal',
		'flip-vertical',
		'ghost',
		'has-collapsed-size',
		'hover-range-end',
		'hover-range-start',
		'in-hover-range',
		'inline',
		'instant',
		'last',
		'maximized',
		'measured',
		'minimized',
		'nested-drawer-open',
		'nested-drawer-swiping',
		'outside-range',
		'panning',
		'pinch',
		'ready',
		'renaming',
		'scrubbing',
		'selectable',
		'skippable',
		'ssr',
		'stack',
		'staged',
		'swiping',
		'trigger-proxy',
		'inerted',
	];
	const variants = [
		{modifier: '', selector: (attribute: string) => `&[${attribute}]`},
		{modifier: 'not-', selector: (attribute: string) => `&:not([${attribute}])`},
		{modifier: 'group-', selector: (attribute: string) => `.group[${attribute}] &`},
		{modifier: 'peer-', selector: (attribute: string) => `.peer[${attribute}] ~ &`},
	];

	async function checkVariants(variant: string, attribute: string) {
		const candidates = variants.map(({modifier}) => `ui-${modifier}${variant}:block`);
		const css = (await generateCss(candidates.join(' '))).replace(WHITESPACE_REGEX, WHITESPACE);
		for (const [index, {selector}] of variants.entries()) {
			const className = `.${candidates[index].replace(/([:[\]])/g, '\\$1').replace(/,/g, '\\2c ')}`;
			expect(css).toContain(`${selector(attribute).replace('&', className)} { display: block }`);
		}
	}

	it.each(flags)('supports data-%s in all four variant forms', async (attribute) => {
		await checkVariants(attribute, `data-${attribute}`);
	});

	it.each([
		['placement-center', 'placement', 'center'],
		['ghost-before', 'ghost', 'before'],
		['ghost-after', 'ghost', 'after'],
		['axis-horizontal', 'axis', 'horizontal'],
		['axis-ne', 'axis', 'ne'],
		['position-nw', 'position', 'nw'],
		['shape-circle', 'shape', 'circle'],
		['shape-rectangle', 'shape', 'rectangle'],
		['layout-grid', 'layout', 'grid'],
		['layout-linear', 'layout', 'linear'],
		['stage-default', 'stage', 'default'],
		['stage-maximized', 'stage', 'maximized'],
		['stage-minimized', 'stage', 'minimized'],
		['swipe-direction-left', 'swipe-direction', 'left'],
		['swipe-direction-right', 'swipe-direction', 'right'],
		['swipe-direction-up', 'swipe-direction', 'up'],
		['swipe-direction-down', 'swipe-direction', 'down'],
		['nested-dialog', 'nested', 'dialog'],
		['has-nested-menu', 'has-nested', 'menu'],
		['close-on-select', 'close-on-select', 'true'],
		['type-branch', 'type', 'branch'],
		['type-leaf', 'type', 'leaf'],
		['type-dayPeriod', 'type', 'dayPeriod'],
		['type-week-number', 'type', 'week-number'],
		['type-hours', 'type', 'hours'],
		['type-checkbox', 'type', 'checkbox'],
		['type-rejected', 'type', 'rejected'],
		['type-next', 'type', 'next'],
		['index-path-[0,1]', 'index-path', '0,1'],
		['name-[volume]', 'name', 'volume'],
		['ownedby-[dialog-1]', 'ownedby', 'dialog-1'],
		['step-[intro]', 'step', 'intro'],
		['trigger-id-[nav-1]', 'trigger-id', 'nav-1'],
		['trigger-proxy-id-[proxy-1]', 'trigger-proxy-id', 'proxy-1'],
		['activedescendant-[item-1]', 'activedescendant', 'item-1'],
		['controls-[panel-1]', 'controls', 'panel-1'],
		['uid-[menu-1]', 'uid', 'menu-1'],
		['max-[100]', 'max', '100'],
		['week-index-[2]', 'week-index', '2'],
		['value-[custom]', 'value', 'custom'],
	])('supports %s in all four variant forms', async (variant, attribute, value) => {
		await checkVariants(variant, `data-${attribute}="${value}"`);
	});

	it.each(['loading', 'complete', 'paused'])(
		'supports both data-%s and its data-state value',
		async (state) => {
			const css = (await generateCss(`ui-${state}:block ui-not-${state}:block`)).replace(
				WHITESPACE_REGEX,
				WHITESPACE,
			);
			expect(css).toContain(`.ui-${state}\\:block[data-${state}]`);
			expect(css).toContain(`.ui-${state}\\:block[data-state="${state}"]`);
			expect(css).toContain(`.ui-not-${state}\\:block:not([data-${state}])`);
			expect(css).toContain(`.ui-not-${state}\\:block:not([data-state="${state}"])`);
		},
	);

	it('supports the marquee idle state', async () => {
		await checkVariants('idle', 'data-state="idle"');
	});

	it('negates close-on-select by excluding true rather than requiring false', async () => {
		const css = (await generateCss('ui-not-close-on-select:block')).replace(
			WHITESPACE_REGEX,
			WHITESPACE,
		);
		expect(css).toBe(
			'.ui-not-close-on-select\\:block:not([data-close-on-select="true"]) { display: block }',
		);
	});

	it('does not generate explicit close-on-select value variants', async () => {
		const css = await generateCss(
			'ui-close-on-select:block ui-close-on-select-true:block ui-close-on-select-false:block ui-not-close-on-select-true:block ui-not-close-on-select-false:block',
		);
		expect(css.replace(WHITESPACE_REGEX, WHITESPACE)).toBe(
			'.ui-close-on-select\\:block[data-close-on-select="true"] { display: block }',
		);
	});

	it('supports new attributes with a custom prefix', async () => {
		const css = await generateCss('zag-swiping:block zag-stage-maximized:block', 'zag');
		expect(css).toContain('[data-swiping]');
		expect(css).toContain('[data-stage="maximized"]');
		expect(css).not.toContain('.ui-');
	});
});

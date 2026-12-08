<script lang="ts">
	import { formatLifeTotal } from '$lib/utils/lifeTotal';

	export let value: number;
	export let underline = false;
	export let orientation: 'up' | 'down' | 'left' | 'right' = 'up';
	$: formatted = formatLifeTotal(value);
	$: infinityRotation =
		value === Infinity
			? orientation === 'right'
				? '90deg'
				: orientation === 'left'
					? '-90deg'
					: '0deg'
			: '0deg';
</script>

<span
	style="display: inline-flex; align-items: baseline; white-space: nowrap;"
	style:font-size={Math.abs(value) > 999 && value !== Infinity ? '0.8em' : '1em'}
	style:transform={value === Infinity ? `rotate(${infinityRotation})` : 'none'}
	style:transform-origin="center"
	aria-label={`${formatted.number}${formatted.suffix}`}
>
	{#each formatted.number as digit}
		<span
			style:text-decoration={underline && (digit === '6' || digit === '8' || digit === '9')
				? 'underline'
				: 'none'}
			style:text-underline-offset="0.1em">{digit}</span
		>
	{/each}<span style="font-size: 0.6em">{formatted.suffix}</span>
</span>

<script lang="ts">
	export let level: number = 0;

	$: normalizedLevel = Number.isFinite(level) ? Math.min(4, Math.max(0, Math.floor(level))) : 0;
	$: rarityClass = ['ss-common', 'ss-uncommon', 'ss-rare', 'ss-mythic', 'ss-mythic ss-grad'][
		normalizedLevel
	];
</script>

<!-- This symbol uses the font icon sheet because the mechanic is mostly about compactness,
     not about showing a standalone SVG illustration. -->
<span style="font-size: 1.25rem;">
	<i class={'ss ss-dft ss-1x ss-fw ' + rarityClass}></i>
</span>

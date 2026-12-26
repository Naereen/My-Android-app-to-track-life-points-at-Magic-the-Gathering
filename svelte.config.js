import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const base = process.env.PUBLIC_BASE_PATH || '';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://kit.svelte.dev/docs/integrations#preprocessors
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// Adapter pour générer une application statique (HTML/CSS/JS)
		adapter: adapter({
			strict: false // XXX: experimental!
		}),
		// Utiliser des chemins relatifs pour permettre un déploiement dans n'importe quel sous-dossier
		paths: {
			base: base,
			relative: true
		}
		// csrf: {
		// 	// checkOrigin: false,
		// 	trustedOrigins: [
		// 		'http://localhost:5173',
		// 	],
		// },
	}
};

export default config;

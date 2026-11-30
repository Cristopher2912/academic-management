/**
 * Jamstack – Cristopher Alquinga
 * output: "export" → `npm run build` genera la carpeta out/ con HTML, CSS y JS estáticos.
 * Esa carpeta se puede subir a cualquier CDN (Netlify, Vercel, GitHub Pages, Cloudflare Pages)
 * sin servidor: la presentación está DESACOPLADA del backend.
 */
const config = { output: "export", images: { unoptimized: true } };
export default config;

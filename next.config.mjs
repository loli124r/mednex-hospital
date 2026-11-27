/** Static export for GitHub Pages. NEXT_PUBLIC_BASE_PATH is set by the deploy workflow (e.g. /mednex-hospital). */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
export default { output: "export", trailingSlash: true, images: { unoptimized: true }, basePath: basePath || undefined, assetPrefix: basePath || undefined };

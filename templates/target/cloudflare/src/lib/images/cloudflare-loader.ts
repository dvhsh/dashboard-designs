/**
 * @file cloudflare-loader.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description next/image loader for Workers, where Next's own optimizer does not run. Cloudflare
 *   Images resizes at /cdn-cgi/image/ and picks AVIF or WebP from the browser's Accept header.
 *   Needs Image Transformations enabled on the zone; in development it returns the original. Set as images.loaderFile in next.config.ts.
 * @whererun [SHARED]
 */

/** Default quality when the caller passes none. */
const QUALITY = 75;

type LoaderInput = { src: string; width: number; quality?: number };

/**
 * The resized image URL.
 * @param input.src Image path or absolute URL.
 * @param input.width Width next/image picked from `sizes`.
 * @param input.quality 1-100; 75 when absent.
 */
export const cloudflareLoader = ({ src, width, quality }: LoaderInput): string =>
  // `next dev` has no /cdn-cgi/image/ in front of it: serve the original file.
  process.env.NODE_ENV === "development"
    ? src
    : `/cdn-cgi/image/width=${width},quality=${quality ?? QUALITY},format=auto/${src.replace(/^\//, "")}`;

export default cloudflareLoader;

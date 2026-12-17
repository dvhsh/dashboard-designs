/**
 * @file image-placeholder.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Picks next/image's placeholder: blur when blur data exists (a static JPEG, PNG,
 *   WebP or AVIF import, or a stored blurDataURL), none otherwise. Next has no blur data for
 *   static SVG or GIF imports and errors on placeholder="blur" without it.
 * @whererun [SHARED]
 */

import type { StaticImageData } from "next/image";

/**
 * "blur" when there is blur data for the image, else "empty".
 * @param src The image: a path, URL or static import.
 * @param blurDataURL A stored preview for remote images.
 */
export const placeholderFor = (
  src: string | StaticImageData | { default: StaticImageData },
  blurDataURL?: string,
): "blur" | "empty" => {
  const data = typeof src === "object" ? ("default" in src ? src.default : src) : undefined;
  return blurDataURL || data?.blurDataURL ? "blur" : "empty";
};

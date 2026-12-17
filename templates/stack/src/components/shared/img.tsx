/**
 * @file img.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The only image component: next/image (AVIF or WebP at the width the layout needs,
 *   lazy below the fold) with a blur placeholder whenever one exists, so nothing pops in or
 *   shifts. A `fill` image must say how wide it renders through `sizes`.
 * @whererun [SHARED]
 */

import Image, { type ImageProps } from "next/image";
import { placeholderFor } from "@/utils/image-placeholder";

type ImgProps = Omit<ImageProps, "fill" | "sizes"> &
  (
    | {
        fill: true /** Rendered width per breakpoint, e.g. "(min-width: 768px) 33vw, 100vw". */;
        sizes: string;
      }
    | { fill?: false; sizes?: string }
  );

/**
 * next/image with blur whenever blur data exists: raster static imports, or remote images given
 * `blurDataURL`. Others (SVG, GIF, remote without a preview) render without a placeholder.
 * @param props next/image props; `fill` requires `sizes`.
 */
export const Img = ({ placeholder, blurDataURL, src, ...props }: ImgProps) => (
  <Image
    src={src}
    blurDataURL={blurDataURL}
    placeholder={placeholder ?? placeholderFor(src, blurDataURL)}
    {...props}
  />
);

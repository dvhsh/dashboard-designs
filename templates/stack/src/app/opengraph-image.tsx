/**
 * @file opengraph-image.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The link preview image (og:image and twitter:image) for every route: the app's name and description.
 * @whererun [SERVER]
 */

import { ImageResponse } from "next/og";
import { PWA_APP } from "@/constants/pwa";

/** Alt text for the preview. */
export const alt = PWA_APP.name;

/** 1200 × 630, the size every network crops least. */
export const size = { width: 1200, height: 630 };

/** PNG output. */
export const contentType = "image/png";

/** The preview: name and description on the page background, left aligned on one edge. */
const OpengraphImage = () =>
  new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 28,
        padding: 116,
        background: PWA_APP.color,
        color: PWA_APP.textColor,
      }}
    >
      <div style={{ fontSize: 88, fontWeight: 600, lineHeight: 1.1 }}>{PWA_APP.name}</div>
      <div style={{ fontSize: 36, lineHeight: 1.4, opacity: 0.75 }}>{PWA_APP.description}</div>
    </div>,
    size,
  );

export default OpengraphImage;

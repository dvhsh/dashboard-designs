/**
 * @file totp-qr.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The TOTP setup QR code, drawn as SVG from uqr's module grid (no innerHTML).
 * @whererun [CLIENT]
 */
"use client";

import { encode } from "uqr";

/**
 * A QR code for an otpauth:// URI, black on white so every camera reads it in dark mode too.
 * @param props The URI to encode.
 */
export const TotpQr = ({ uri }: { uri: string }) => {
  const { data, size } = encode(uri, { border: 2 });
  const path = data
    .flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="aspect-square w-full max-w-xs bg-white text-black"
      role="img"
      aria-label="QR code for your authenticator app"
      shapeRendering="crispEdges"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
};

/**
 * @file service-worker-register.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Registers /sw.js after load, in production builds only (a dev server's files change under it). Mount once in the root layout.
 * @whererun [CLIENT]
 */
"use client";

import { useEffect } from "react";

/** Renders nothing. */
const ServiceWorkerRegister = (): null => {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined); // The app works without it; only install and offline are lost.
    };
    if (document.readyState === "complete") return register();
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
};

export default ServiceWorkerRegister;

/**
 * @file theme-script.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Applies a stored theme before first paint, so a pinned light or dark theme never
 *   flashes the system one. Render first inside <body>.
 * @whererun [SERVER]
 */

const SCRIPT =
  'try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){/* storage blocked: keep the system theme */}';

/** Inline script that sets data-theme from localStorage. */
export const ThemeScript = () => (
  // biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed string, no user input.
  <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
);

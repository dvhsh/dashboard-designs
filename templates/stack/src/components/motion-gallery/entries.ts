/**
 * @file entries.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Every motion component, with its tier and the /motion gallery section that
 *   shows it. A test fails when a file in src/components/shared/motion/ has no entry.
 * @whererun [SHARED]
 */

/** Where an entry appears on /motion. "wiring" ones run app-wide and are listed, not demoed. */
export type GallerySection =
  "buttons" | "numbers-text" | "menus-inputs" | "lists-surfaces" | "expressive" | "wiring";

/** One motion component in the gallery. */
export type GalleryEntry = {
  /** Component name. */
  name: string;
  /** Strict (dashboard rules) or expressive (fenced, playful). */
  tier: "strict" | "expressive";
  /** Path under src/components/shared/motion/, without `.tsx`. */
  file: string;
  /** Gallery section. */
  section: GallerySection;
  /** When to use it, in a few words. */
  use: string;
};

/** Every motion component. */
export const GALLERY_ENTRIES: GalleryEntry[] = [
  { name: "Press", tier: "strict", file: "press", section: "buttons", use: "every button" },
  {
    name: "ProgressButton",
    tier: "strict",
    file: "progress-button",
    section: "buttons",
    use: "one awaited action",
  },
  {
    name: "TextSwap",
    tier: "strict",
    file: "text-swap",
    section: "buttons",
    use: "Save, Saving, Saved",
  },
  {
    name: "ToggleSquash",
    tier: "strict",
    file: "toggle-squash",
    section: "buttons",
    use: "on/off settings",
  },
  {
    name: "CheckboxCheck",
    tier: "strict",
    file: "checkbox-check",
    section: "buttons",
    use: "a checkbox with a drawn tick",
  },
  {
    name: "CheckDraw",
    tier: "strict",
    file: "check-draw",
    section: "buttons",
    use: "success states",
  },
  {
    name: "HoldToConfirm",
    tier: "strict",
    file: "hold-to-confirm",
    section: "buttons",
    use: "irreversible actions",
  },
  {
    name: "MorphIcon",
    tier: "strict",
    file: "morph-icon",
    section: "buttons",
    use: "copy to copied",
  },
  {
    name: "ExpandingButton",
    tier: "strict",
    file: "expanding-button",
    section: "buttons",
    use: "icon toolbars",
  },
  {
    name: "ThemeSwitch",
    tier: "strict",
    file: "theme-switch",
    section: "buttons",
    use: "theme wipe",
  },
  {
    name: "AnimatedNumber",
    tier: "strict",
    file: "animated-number",
    section: "numbers-text",
    use: "KPIs that count",
  },
  {
    name: "Odometer",
    tier: "strict",
    file: "odometer",
    section: "numbers-text",
    use: "meters and totals",
  },
  {
    name: "NumberPop",
    tier: "strict",
    file: "number-pop",
    section: "numbers-text",
    use: "badge counts",
  },
  {
    name: "ShimmerText",
    tier: "strict",
    file: "shimmer-text",
    section: "numbers-text",
    use: "streaming status",
  },
  {
    name: "TextReveal",
    tier: "strict",
    file: "text-reveal",
    section: "numbers-text",
    use: "a heading on first paint",
  },
  {
    name: "LearnMoreHover",
    tier: "strict",
    file: "learn-more-hover",
    section: "numbers-text",
    use: "text links with an arrow",
  },
  {
    name: "PopoverMotion",
    tier: "strict",
    file: "popover-motion",
    section: "menus-inputs",
    use: "menus, dropdowns, popovers",
  },
  {
    name: "MenuMorph",
    tier: "strict",
    file: "menu-morph",
    section: "menus-inputs",
    use: "submenus in one surface",
  },
  {
    name: "HoverMenu",
    tier: "strict",
    file: "hover-menu",
    section: "menus-inputs",
    use: "hover submenus that stay open on the way over (menu aim)",
  },
  {
    name: "SearchExpand",
    tier: "strict",
    file: "search-expand",
    section: "menus-inputs",
    use: "search in a toolbar",
  },
  {
    name: "InputClear",
    tier: "strict",
    file: "input-clear",
    section: "menus-inputs",
    use: "clearable filters",
  },
  {
    name: "FieldFeedback",
    tier: "strict",
    file: "field-feedback",
    section: "menus-inputs",
    use: "field errors and saves",
  },
  {
    name: "TabIndicator",
    tier: "strict",
    file: "tab-indicator",
    section: "menus-inputs",
    use: "view switches",
  },
  {
    name: "SlideDirection",
    tier: "strict",
    file: "slide-direction",
    section: "menus-inputs",
    use: "steps and paging",
  },
  {
    name: "AvatarGroup",
    tier: "strict",
    file: "avatar-group",
    section: "lists-surfaces",
    use: "who is on it",
  },
  {
    name: "SortableList",
    tier: "strict",
    file: "sortable-list",
    section: "lists-surfaces",
    use: "user-ordered lists",
  },
  {
    name: "ExpandingCard",
    tier: "strict",
    file: "expanding-card",
    section: "lists-surfaces",
    use: "detail on demand",
  },
  {
    name: "Stagger",
    tier: "strict",
    file: "stagger",
    section: "lists-surfaces",
    use: "first paint of a grid",
  },
  {
    name: "SwipeRow",
    tier: "strict",
    file: "swipe-row",
    section: "lists-surfaces",
    use: "touch list actions",
  },
  {
    name: "SelectionStack",
    tier: "strict",
    file: "selection-stack",
    section: "lists-surfaces",
    use: "what a bulk action touches",
  },
  {
    name: "FloatingToolbar",
    tier: "strict",
    file: "floating-toolbar",
    section: "lists-surfaces",
    use: "bulk actions",
  },
  {
    name: "EmptyState",
    tier: "strict",
    file: "empty-state",
    section: "lists-surfaces",
    use: "list to empty and back",
  },
  {
    name: "ProgressBar",
    tier: "strict",
    file: "progress-bar",
    section: "lists-surfaces",
    use: "uploads and jobs",
  },
  {
    name: "Sheet",
    tier: "strict",
    file: "sheet",
    section: "lists-surfaces",
    use: "side and bottom panels",
  },
  {
    name: "Toaster",
    tier: "strict",
    file: "toaster",
    section: "lists-surfaces",
    use: "the toast stack",
  },
  {
    name: "LikeButton",
    tier: "expressive",
    file: "expressive/like-button",
    section: "expressive",
    use: "liquid heart",
  },
  {
    name: "GooeyPlus",
    tier: "expressive",
    file: "expressive/gooey-plus",
    section: "expressive",
    use: "a create menu that buds",
  },
  {
    name: "TextDecode",
    tier: "expressive",
    file: "expressive/text-decode",
    section: "expressive",
    use: "a reveal moment",
  },
  {
    name: "Confetti",
    tier: "expressive",
    file: "expressive/confetti",
    section: "expressive",
    use: "rare wins",
  },
  {
    name: "Tilt",
    tier: "expressive",
    file: "expressive/tilt",
    section: "expressive",
    use: "3D and velocity tilt",
  },
  {
    name: "CardStack",
    tier: "expressive",
    file: "expressive/card-stack",
    section: "expressive",
    use: "a fan of cards",
  },
  {
    name: "CarouselDepth",
    tier: "expressive",
    file: "expressive/carousel-depth",
    section: "expressive",
    use: "showcase slides",
  },
  {
    name: "OrganicShimmer",
    tier: "expressive",
    file: "expressive/organic-shimmer",
    section: "expressive",
    use: "a living hero",
  },
  {
    name: "Magnetic",
    tier: "expressive",
    file: "expressive/magnetic",
    section: "expressive",
    use: "one hero button",
  },
  {
    name: "Spotlight",
    tier: "expressive",
    file: "expressive/spotlight",
    section: "expressive",
    use: "a glow under the pointer",
  },
  {
    name: "Overscroll",
    tier: "expressive",
    file: "expressive/overscroll",
    section: "expressive",
    use: "elastic edges",
  },
  {
    name: "MotionProvider",
    tier: "strict",
    file: "motion-provider",
    section: "wiring",
    use: "root layout: reduced motion",
  },
  {
    name: "RouteProgress",
    tier: "strict",
    file: "route-progress",
    section: "wiring",
    use: "root layout: navigation bar",
  },
  {
    name: "ToastItem",
    tier: "strict",
    file: "toast-item",
    section: "wiring",
    use: "one toast inside Toaster",
  },
  {
    name: "SheetPanel",
    tier: "strict",
    file: "sheet-panel",
    section: "wiring",
    use: "the panel inside Sheet",
  },
  {
    name: "MotionRows",
    tier: "strict",
    file: "motion-rows",
    section: "wiring",
    use: "records list rows (/records)",
  },
  {
    name: "FadeIn",
    tier: "strict",
    file: "fade-in",
    section: "wiring",
    use: "streamed skeleton swaps (/overview)",
  },
  {
    name: "Reveal",
    tier: "strict",
    file: "reveal",
    section: "wiring",
    use: "client-data skeleton swaps",
  },
];

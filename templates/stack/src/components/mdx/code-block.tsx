/**
 * @file code-block.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A highlighted code block: Shiki's markup from the build, a language label, a copy button, and keyboard scrolling for long lines.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import {
  Children,
  type ComponentProps,
  isValidElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { MorphIcon } from "@/components/shared/motion/morph-icon";
import { Press } from "@/components/shared/motion/press";
import { announce } from "@/lib/feedback/announce";

/** How long "Copied" shows before the button resets. */
const COPIED_MS = 2000;

/**
 * The language Shiki named on the inner code (`language-ts`), shown as the label. "text" is the
 * fallback for an unlisted language, so it gets no label.
 * @param children The `pre` children.
 */
const languageOf = (children: ReactNode): string | undefined => {
  const code = Children.toArray(children)[0];
  if (!isValidElement<{ className?: string }>(code)) return undefined;
  const lang = /(?:^|\s)language-([\w-]+)/.exec(code.props.className ?? "")?.[1];
  return lang === "text" ? undefined : lang;
};

/**
 * Replaces MDX's `pre`.
 * @param props `pre` props from Shiki. Its own tab stop is dropped: the scroll region is the stop.
 */
export const CodeBlock = ({
  children,
  className = "",
  "data-language": named,
  tabIndex: _shikiTabStop,
  ...rest
}: ComponentProps<"pre"> & { "data-language"?: string }) => {
  const t = useTranslations("help");
  const language = named ?? languageOf(children);
  const pre = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "");
      setCopied(true);
    } catch {
      announce(t("copyFailed"));
    }
  };
  return (
    <div className="concentric border-border relative my-4 border">
      <div className="border-border text-muted-fg flex items-center justify-between border-b px-3 py-1 text-xs">
        {language ? <span data-code-label="">{language}</span> : <span />}
        <Press
          aria-label={copied ? t("copied") : t("copy")}
          className="min-h-5 min-w-5 px-1 pointer-coarse:min-h-6 pointer-coarse:min-w-6"
          onClick={copy}
        >
          <MorphIcon state={copied ? "b" : "a"} a="⧉" b="✓" />
        </Press>
      </div>
      <section
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must take focus to scroll by keyboard
        tabIndex={0}
        aria-label={language ? t("languageCode", { language }) : t("code")}
        className="overflow-x-auto"
      >
        <pre {...rest} ref={pre} className={`w-max min-w-full p-3 text-sm ${className}`}>
          {children}
        </pre>
      </section>
    </div>
  );
};

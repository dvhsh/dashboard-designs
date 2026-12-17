/**
 * @file code-block.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A highlighted code block: Shiki's markup from the build, a language label, a copy button, and keyboard scrolling for long lines.
 * @whererun [CLIENT]
 */

"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";
import { MorphIcon } from "@/components/shared/motion/morph-icon";
import { Press } from "@/components/shared/motion/press";
import { announce } from "@/lib/feedback/announce";

/** How long "Copied" shows before the button resets. */
const COPIED_MS = 2000;

/**
 * Replaces MDX's `pre`.
 * @param props `pre` props from Shiki; `data-language` names the label.
 */
export const CodeBlock = ({
  children,
  className = "",
  "data-language": language,
  ...rest
}: ComponentProps<"pre"> & { "data-language"?: string }) => {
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
      announce("Copy failed");
    }
  };
  return (
    <div className="concentric border-border relative my-4 border">
      <div className="border-border text-muted-fg flex items-center justify-between border-b px-3 py-1 text-xs">
        {language ? <span data-code-label="">{language}</span> : <span />}
        <Press
          aria-label={copied ? "Copied" : "Copy code"}
          className="min-h-6 min-w-6 px-1 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
          onClick={copy}
        >
          <MorphIcon state={copied ? "b" : "a"} a="⧉" b="✓" />
        </Press>
      </div>
      <section
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must take focus to scroll by keyboard
        tabIndex={0}
        aria-label={language ? `${language} code` : "Code"}
        className="overflow-x-auto focus-visible:outline-offset-[-2px]"
      >
        <pre {...rest} ref={pre} className={`w-max min-w-full p-3 text-sm ${className}`}>
          {children}
        </pre>
      </section>
    </div>
  );
};

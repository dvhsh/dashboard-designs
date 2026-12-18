/**
 * @file captcha.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The captcha widget inside an auth form. Loads the provider's script once, keeps the
 *   token in a hidden `captcha` field, and asks for a new token after every failed submit, because
 *   a token works once.
 * @whererun [CLIENT]
 */
"use client";

import { useLocale, useTranslations } from "next-intl";
import { use, useEffect, useRef, useState } from "react";
import { FormError } from "@/components/shared/form-error";
import { Input } from "@/components/ui/input";
import type { CaptchaAction } from "@/constants/captcha";
import { CAPTCHA_PROVIDERS } from "@/lib/captcha/providers";
import { CaptchaContext } from "./captcha-scope";

/** Calls onReady when the script at `src` has loaded, or onFail when it cannot; one tag per page. */
const loadScript = (
  src: string,
  ready: () => boolean,
  onReady: () => void,
  onFail: () => void,
): (() => void) => {
  if (ready()) {
    onReady();
    return () => {};
  }
  let tag = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (!tag) {
    tag = document.createElement("script");
    tag.src = src;
    tag.async = true;
    document.head.append(tag);
  }
  tag.addEventListener("load", onReady);
  tag.addEventListener("error", onFail);
  const added = tag;
  return () => {
    added.removeEventListener("load", onReady);
    added.removeEventListener("error", onFail);
  };
};

/**
 * The widget. Renders nothing when captcha is off.
 * @param attempt The form's action state; a new one after a submit means the token was spent.
 * @param action Which form this is; the server accepts the token only for it.
 */
export const Captcha = ({ attempt, action }: { attempt: unknown; action: CaptchaAction }) => {
  const config = use(CaptchaContext);
  const t = useTranslations("auth");
  const locale = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const reset = useRef<() => void>(undefined);
  const seen = useRef(attempt);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [token, setToken] = useState("");
  const provider = config ? CAPTCHA_PROVIDERS[config.provider] : undefined;

  useEffect(() => {
    if (!provider) return;
    return loadScript(
      provider.script,
      provider.ready,
      () => setReady(true),
      () => setFailed(true),
    );
  }, [provider]);

  useEffect(() => {
    const el = box.current;
    if (!ready || !provider || !config || !el) return;
    reset.current = provider.render(el, { ...config, locale, action, onToken: setToken });
    return () => {
      reset.current = undefined;
      el.replaceChildren();
    };
  }, [ready, provider, config, locale, action]);

  useEffect(() => {
    if (seen.current === attempt) return;
    seen.current = attempt;
    reset.current?.();
  }, [attempt]);

  if (!config || !provider) return null;
  return (
    <fieldset
      aria-label={t("captcha.label")}
      className={config.mode === "interactive" ? "min-h-7" : undefined}
    >
      <div ref={box} />
      {failed ? <FormError message="auth.captcha.blocked" /> : null}
      <Input type="hidden" name="captcha" value={token} />
    </fieldset>
  );
};

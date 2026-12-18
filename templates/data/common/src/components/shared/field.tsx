/**
 * @file field.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A labelled input with its error, wired for screen readers. It checks itself with the browser's constraint validation when focus leaves it, and clears the error as soon as the value is fixed. The server still decides.
 * @whererun [CLIENT]
 */
"use client";

import { type ComponentProps, type FocusEvent, type InputEvent, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";
import { fieldMessage } from "@/lib/forms/validity";

/**
 * Props: the input's own, plus its label, server error and an optional hint (text or a key) that
 * shows under the field until an error takes its place. `attempt` is the form state: a new
 * one shows the server error again, even when its text is the same as last time.
 */
export type FieldProps = ComponentProps<"input"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  attempt?: unknown;
};

/** What the input says about itself right now. */
const check = (input: HTMLInputElement) => fieldMessage(input.validity, input);

/**
 * One form field. Quiet while the person types the first time; checks when focus leaves; once
 * it has shown an error, re-checks on every keystroke so the error goes as soon as it is fixed.
 * A server error shows until the field is edited.
 */
export const Field = ({
  name,
  label,
  error,
  hint,
  attempt,
  id: given,
  onBlur,
  onInput,
  "aria-describedby": describedBy,
  ...props
}: FieldProps) => {
  const text = useText();
  // Two forms on one page may share a field name (change email, invite by email), so the id is
  // unique per instance: a name-only id would point both labels at the first input.
  const auto = useId();
  const id = given ?? `field-${name}-${auto.replace(/[^\w-]/g, "")}`;
  const [local, setLocal] = useState<string>();
  const [edited, setEdited] = useState(false);
  // A new attempt brings the server's verdict back, even an unchanged one.
  const [seen, setSeen] = useState(attempt);
  if (seen !== attempt) {
    setSeen(attempt);
    setEdited(false);
    // The submit answered: a client check from before it (say, before a password manager filled
    // the field without an input event) must not outrank the server.
    setLocal(undefined);
  }
  const shown = local ?? (edited ? undefined : error);
  const own = shown ? `${id}-error` : hint ? `${id}-hint` : undefined;
  // A caller's own description stays; ours joins it.
  const note = [describedBy, own].filter(Boolean).join(" ") || undefined;

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    setLocal(check(event.currentTarget));
    onBlur?.(event);
  };
  const handleInput = (event: InputEvent<HTMLInputElement>) => {
    // Re-check only once an error is up: typing never raises a new one.
    if (local) setLocal(check(event.currentTarget));
    setEdited(true);
    onInput?.(event);
  };

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={shown ? true : undefined}
        aria-describedby={note}
        onBlur={handleBlur}
        onInput={handleInput}
        {...props}
      />
      {shown ? (
        <p id={`${id}-error`} className="text-danger text-sm">
          {text(shown)}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted-fg text-sm">
          {text(hint)}
        </p>
      ) : null}
    </div>
  );
};

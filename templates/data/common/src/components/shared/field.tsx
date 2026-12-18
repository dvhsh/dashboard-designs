/**
 * @file field.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A labelled input with its error, wired for screen readers.
 * @whererun [SERVER]
 */

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useText } from "@/i18n/use-text";

/** Props: the input's own, plus its label and error. */
export type FieldProps = ComponentProps<"input"> & { name: string; label: string; error?: string };

/** One form field. The error is announced with the field and marks it invalid. */
export const Field = ({ name, label, error, id: given, ...props }: FieldProps) => {
  const text = useText();
  // Two forms on one page may share a field name; give one of them its own id.
  const id = given ?? `field-${name}`;
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="text-danger text-sm">
          {text(error)}
        </p>
      ) : null}
    </div>
  );
};

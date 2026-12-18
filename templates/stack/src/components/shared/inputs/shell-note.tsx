/**
 * @file shell-note.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The hint or the error under a React Aria input; React Aria links it to the control.
 * @whererun [CLIENT]
 */

"use client";

import { Text } from "react-aria-components";
import { useText } from "@/i18n/use-text";

/**
 * The hint or the error under a React Aria field. React Aria links it to the control with
 * `aria-describedby`, next to any description the caller passed.
 * @param props.hint The hint.
 * @param props.shown The error to show, if any.
 */
export const ShellNote = ({ hint, shown }: { hint?: string; shown?: string }) => {
  const text = useText();
  if (shown)
    return (
      <Text slot="errorMessage" className="text-danger text-sm">
        {text(shown)}
      </Text>
    );
  if (hint)
    return (
      <Text slot="description" className="text-muted-fg text-sm">
        {text(hint)}
      </Text>
    );
  return null;
};

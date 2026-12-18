/**
 * @file form-error.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A form-level error, announced when it appears.
 * @whererun [SERVER]
 */

import { useText } from "@/i18n/use-text";

/** Shows `message` in an alert region; renders nothing without one. */
export const FormError = ({ message }: { message?: string }) => {
  const text = useText();
  return message ? (
    <p role="alert" className="text-danger text-sm">
      {text(message)}
    </p>
  ) : null;
};

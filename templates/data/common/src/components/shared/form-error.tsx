/**
 * @file form-error.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A form-level error, announced when it appears.
 * @whererun [SERVER]
 */

/** Shows `message` in an alert region; renders nothing without one. */
export const FormError = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="text-danger text-sm">
      {message}
    </p>
  ) : null;

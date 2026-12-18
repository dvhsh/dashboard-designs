/**
 * @file validity.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Turns the browser's constraint-validation flags into message keys, so a field can say what is wrong when focus leaves it. The server still decides.
 * @whererun [SHARED]
 */

import { keyWith } from "@/i18n/key-with";

/** The parts of an input the messages need. A length of -1 means not set. */
export type FieldConstraints = { type: string; minLength: number; maxLength: number };

/**
 * The message key for a field's current validity, or undefined when it is valid.
 * A missing value wins over any other flag: an empty field is not in the wrong format.
 * @param validity The input's `validity`.
 * @param input The input's `type`, `minLength` and `maxLength`.
 */
export const fieldMessage = (
  validity: ValidityState,
  input: FieldConstraints,
): string | undefined => {
  if (validity.valid) return undefined;
  if (validity.valueMissing) return "errors.fieldRequired";
  if (validity.typeMismatch)
    return input.type === "email" ? "errors.fieldEmail" : "errors.fieldFormat";
  if (validity.tooShort) return keyWith("errors.fieldShort", { min: input.minLength });
  if (validity.tooLong) return `errors.fieldLong?max=${input.maxLength}`;
  return "errors.fieldFormat";
};

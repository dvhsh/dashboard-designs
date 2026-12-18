/**
 * @file date-picker.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One calendar date: typed segments plus a calendar popover, formatted for the locale. Submits `YYYY-MM-DD` and never goes through a JS Date, so no time zone can shift it.
 * @whererun [CLIENT]
 */

"use client";

import type { CalendarDate } from "@internationalized/date";
import { useLocale } from "next-intl";
import { useState } from "react";
import {
  DatePicker as AriaDatePicker,
  Button,
  Calendar,
  DateInput,
  DateSegment,
  Group,
  I18nProvider,
} from "react-aria-components";
import { CalendarBody } from "@/components/shared/inputs/calendar-body";
import { rangeProblem } from "@/components/shared/inputs/date-text";
import { BOX, type ShellProps } from "@/components/shared/inputs/input-item";
import { InputPopover } from "@/components/shared/inputs/input-popover";
import { ShellLabel } from "@/components/shared/inputs/shell-label";
import { ShellNote } from "@/components/shared/inputs/shell-note";
import { useShownError } from "@/components/shared/inputs/use-shown-error";
import { ariaLocale } from "@/i18n/aria-locale";
import { useText } from "@/i18n/use-text";
import { parseIsoDate, toIsoDate } from "@/lib/dates/calendar-date";

/** Props for {@link DatePicker}. Dates are `YYYY-MM-DD` strings. */
export type DatePickerProps = ShellProps & {
  name: string;
  defaultValue?: string;
  value?: string | null;
  onChange?: (iso: string | null) => void;
  min?: string;
  max?: string;
  isRequired?: boolean;
  "aria-describedby"?: string;
};

/** Classes for one editable segment (day, month, year). */
export const SEGMENT =
  "rounded-1 px-px tabular-nums data-[placeholder]:text-muted-fg data-[focused]:bg-accent data-[focused]:text-accent-fg forced-colors:data-[focused]:outline";

/**
 * A date picker inside the field shell.
 * @param props See {@link DatePickerProps}.
 */
export const DatePicker = ({
  name,
  label,
  hint,
  error,
  attempt,
  defaultValue,
  value,
  onChange,
  min,
  max,
  isRequired,
  "aria-describedby": describedBy,
}: DatePickerProps) => {
  const text = useText();
  const locale = ariaLocale(useLocale());
  const { shown, edit } = useShownError(error, attempt);
  const [own, setOwn] = useState<CalendarDate | null>(parseIsoDate(defaultValue));
  const current = value !== undefined ? parseIsoDate(value) : own;
  const problem = rangeProblem(current, { min, max }, locale);
  const note = shown ?? problem;

  return (
    <I18nProvider locale={locale}>
      <AriaDatePicker
        name={name}
        className="flex flex-col gap-1"
        value={current}
        onChange={(d) => {
          edit();
          if (value === undefined) setOwn(d);
          onChange?.(d ? toIsoDate(d) : null);
        }}
        minValue={parseIsoDate(min)}
        maxValue={parseIsoDate(max)}
        isInvalid={Boolean(note)}
        isRequired={isRequired}
        validationBehavior="aria"
        aria-describedby={describedBy}
      >
        <ShellLabel>{label}</ShellLabel>
        <Group className={`${BOX} flex items-center justify-between gap-2`}>
          <DateInput className="flex">
            {(segment) => <DateSegment segment={segment} className={SEGMENT} />}
          </DateInput>
          <Button
            aria-label={text("inputs.openCalendar")}
            data-a11y-open=""
            className="text-muted-fg"
          >
            ▾
          </Button>
        </Group>
        <ShellNote hint={hint} shown={note} />
        <InputPopover wide>
          <Calendar>
            <CalendarBody />
          </Calendar>
        </InputPopover>
      </AriaDatePicker>
    </I18nProvider>
  );
};

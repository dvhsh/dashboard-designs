/**
 * @file date-range-picker.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description A range of calendar dates, typed or picked, with optional quick ranges that count back from today. Submits `${name}From` and `${name}To` as `YYYY-MM-DD`.
 * @whererun [CLIENT]
 */

"use client";

import { type CalendarDate, getLocalTimeZone, startOfMonth, today } from "@internationalized/date";
import { useLocale } from "next-intl";
import { useState } from "react";
import {
  DateRangePicker as AriaDateRangePicker,
  Button,
  DateInput,
  DateSegment,
  Group,
  I18nProvider,
  RangeCalendar,
} from "react-aria-components";
import { CalendarBody } from "@/components/shared/inputs/calendar-body";
import { SEGMENT } from "@/components/shared/inputs/date-picker";
import { type IsoRange, rangeProblem, rangeUpdate } from "@/components/shared/inputs/date-text";
import { BOX, type ShellProps } from "@/components/shared/inputs/input-item";
import { InputPopover } from "@/components/shared/inputs/input-popover";
import { ShellLabel } from "@/components/shared/inputs/shell-label";
import { ShellNote } from "@/components/shared/inputs/shell-note";
import { useShownError } from "@/components/shared/inputs/use-shown-error";
import { Press } from "@/components/shared/motion/press";
import { ariaLocale } from "@/i18n/aria-locale";
import { useText } from "@/i18n/use-text";
import { parseIsoDate } from "@/lib/dates/calendar-date";

export type { IsoRange };

/** Props for {@link DateRangePicker}. */
export type DateRangePickerProps = ShellProps & {
  name: string;
  defaultValue?: IsoRange;
  value?: IsoRange | null;
  onChange?: (range: IsoRange | null) => void;
  min?: string;
  max?: string;
  presets?: boolean;
  /** The zone presets count "today" in: the filter's own zone. Defaults to the browser's. */
  timeZone?: string;
  "aria-describedby"?: string;
};

type Range = { start: CalendarDate; end: CalendarDate };

const toRange = (r: IsoRange | null | undefined): Range | null => {
  const start = parseIsoDate(r?.from);
  const end = parseIsoDate(r?.to);
  return start && end ? { start, end } : null;
};

const PRESETS = {
  today: (now: CalendarDate) => ({ start: now, end: now }),
  last7: (now: CalendarDate) => ({ start: now.subtract({ days: 6 }), end: now }),
  last30: (now: CalendarDate) => ({ start: now.subtract({ days: 29 }), end: now }),
  thisMonth: (now: CalendarDate) => ({ start: startOfMonth(now), end: now }),
} as const;

/**
 * A date-range picker inside the field shell.
 * @param props See {@link DateRangePickerProps}.
 */
export const DateRangePicker = ({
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
  presets = false,
  timeZone,
  "aria-describedby": describedBy,
}: DateRangePickerProps) => {
  const text = useText();
  const locale = ariaLocale(useLocale());
  const { shown, edit } = useShownError(error, attempt);
  const [own, setOwn] = useState<Range | null>(toRange(defaultValue));
  const [draft, setDraft] = useState<Range | null>(null);
  const current = draft ?? (value !== undefined ? toRange(value) : own);
  const reversed = current && current.end.compare(current.start) < 0;
  const note =
    shown ??
    (reversed ? "inputs.rangeReversed" : undefined) ??
    rangeProblem(current?.start ?? null, { min, max }, locale) ??
    rangeProblem(current?.end ?? null, { min, max }, locale);

  const set = (r: Range | null) => {
    edit();
    const { draft: next, emit } = rangeUpdate(r);
    setDraft(next);
    if (value === undefined) setOwn(r);
    if (emit !== undefined) onChange?.(emit);
  };

  return (
    <I18nProvider locale={locale}>
      <div className="flex flex-col gap-1">
        <AriaDateRangePicker
          startName={`${name}From`}
          endName={`${name}To`}
          className="flex flex-col gap-1"
          value={current}
          onChange={set}
          minValue={parseIsoDate(min)}
          maxValue={parseIsoDate(max)}
          isInvalid={Boolean(note)}
          validationBehavior="aria"
          aria-describedby={describedBy}
        >
          <ShellLabel>{label}</ShellLabel>
          <Group className={`${BOX} flex items-center justify-between gap-2`}>
            <span className="flex items-center gap-1">
              <DateInput slot="start" className="flex">
                {(segment) => <DateSegment segment={segment} className={SEGMENT} />}
              </DateInput>
              <span aria-hidden="true">–</span>
              <DateInput slot="end" className="flex">
                {(segment) => <DateSegment segment={segment} className={SEGMENT} />}
              </DateInput>
            </span>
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
            <RangeCalendar>
              <CalendarBody />
            </RangeCalendar>
          </InputPopover>
        </AriaDateRangePicker>
        {presets ? (
          <fieldset className="flex flex-wrap gap-1">
            <legend className="sr-only">{text("inputs.presetsLabel")}</legend>
            {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
              <Press
                key={key}
                type="button"
                className="rounded-2 border px-2 py-px text-sm"
                onClick={() => set(PRESETS[key](today(timeZone ?? getLocalTimeZone())))}
              >
                {text(`inputs.presets.${key}`)}
              </Press>
            ))}
          </fieldset>
        ) : null}
      </div>
    </I18nProvider>
  );
};

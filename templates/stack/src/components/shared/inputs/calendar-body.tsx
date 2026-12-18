/**
 * @file calendar-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The month heading, previous and next buttons and day grid, shared by the single and range calendars.
 * @whererun [CLIENT]
 */

"use client";

import { Button, CalendarCell, CalendarGrid, Heading } from "react-aria-components";

const NAV = "rounded-2 px-2 py-1 data-[hovered]:bg-surface-2";
const CELL =
  "rounded-2 tabular-nums flex size-6 items-center justify-center data-[outside-month]:hidden data-[disabled]:text-muted-fg data-[unavailable]:line-through data-[selected]:bg-accent data-[selected]:text-accent-fg data-[focus-visible]:outline-2 data-[focus-visible]:outline-accent";

/** The inside of a `Calendar` or `RangeCalendar`; React Aria's context says which. */
export const CalendarBody = () => (
  <div className="p-2">
    <header className="flex items-center justify-between gap-2 pb-2">
      <Button slot="previous" className={NAV}>
        ‹
      </Button>
      <Heading className="font-medium" />
      <Button slot="next" className={NAV}>
        ›
      </Button>
    </header>
    <CalendarGrid>{(date) => <CalendarCell date={date} className={CELL} />}</CalendarGrid>
  </div>
);

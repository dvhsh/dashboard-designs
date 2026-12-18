/**
 * @file report.ts
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The overview's sample report form: its owners and tags, and the server's check of a submitted report. Nothing is stored.
 * @whererun [SERVER]
 */

import { dayAfterIso, parseIsoDate } from "@/lib/dates/calendar-date";

/** Sample owners: ids and display names (names are data, not copy). */
export const REPORT_OWNERS = [
  { id: "ana", label: "Ana Souza" },
  { id: "ben", label: "Ben Okafor" },
  { id: "chen", label: "Chen Wei" },
  { id: "dara", label: "Dara Ní Bhriain" },
] as const;

/** Tag ids; their labels are `overview.report.tags.<id>`. */
export const REPORT_TAGS = ["billing", "ops", "growth", "design"] as const;

/** At most this many tags. */
export const REPORT_MAX_TAGS = 3;

/** Largest attachment, matching Next's default server-action body limit. */
export const REPORT_MAX_BYTES = 1_000_000;

/** What the form sent, to refill it after an error. */
export type ReportValues = { owner: string; tags: string[]; due: string };

/** The action's answer: ok with the values, or field errors (message keys) with the values. */
export type ReportState = {
  ok?: true;
  fields?: Partial<Record<"owner" | "tags" | "due" | "attachments", string>>;
  values?: ReportValues;
  files?: number;
};

const text = (v: FormDataEntryValue | null): string => (typeof v === "string" ? v : "");

/**
 * The day "today" means for the person: the browser's date when it is within a day of the
 * server's (time zones put them up to a day apart), else the server's.
 * @param sent The form's `today`, from the browser.
 * @param server The server's today, UTC.
 */
const personToday = (sent: string, server: string): string => {
  const day = parseIsoDate(sent);
  if (!day) return server;
  const iso = day.toString();
  return iso === server || dayAfterIso(iso) === server || dayAfterIso(server) === iso
    ? iso
    : server;
};

/**
 * Checks a submitted report.
 * @param form The submitted form; `today` is the browser's date.
 * @param serverToday Today on the server as `YYYY-MM-DD` (UTC).
 */
export const checkReport = (form: FormData, serverToday: string): ReportState => {
  const today = personToday(text(form.get("today")), serverToday);
  const values: ReportValues = {
    owner: text(form.get("owner")),
    tags: [...new Set(form.getAll("tags").map(text))],
    due: text(form.get("due")),
  };
  // A file input with nothing picked still sends one empty, nameless file.
  const files = form
    .getAll("attachments")
    .filter((f): f is File => f instanceof File && f.name !== "");
  const fields: NonNullable<ReportState["fields"]> = {};
  if (!REPORT_OWNERS.some((o) => o.id === values.owner))
    fields.owner = "overview.report.ownerRequired";
  if (
    values.tags.length > REPORT_MAX_TAGS ||
    values.tags.some((t) => !(REPORT_TAGS as readonly string[]).includes(t))
  )
    fields.tags = "overview.report.tagsInvalid";
  const due = parseIsoDate(values.due);
  if (!due) fields.due = "overview.report.dueRequired";
  else if (values.due < today) fields.due = "overview.report.dueInPast";
  if (files.some((f) => f.size > REPORT_MAX_BYTES))
    fields.attachments = "overview.report.attachmentTooBig";
  if (Object.keys(fields).length > 0) return { fields, values };
  return { ok: true, values, files: files.length };
};

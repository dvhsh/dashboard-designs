/**
 * @file principle-demos.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description /motion demos for the UI principle components: ScrollPeek (closure),
 *   SetupChecklist (Zeigarnik), the EmptyMessage kinds and InlineNotice (banner blindness).
 *   i18n-ignore-file: dev-only gallery behind MOTION_GALLERY; its demo copy stays English.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import { Card } from "@/components/shared/card";
import { EmptyMessage } from "@/components/shared/empty-message";
import { InlineNotice } from "@/components/shared/inline-notice";
import { ScrollPeek } from "@/components/shared/scroll-peek";
import { SetupChecklist } from "@/components/shared/setup-checklist";

const PROJECTS = ["Atlas", "Borealis", "Cinder", "Delta", "Ember"];

/** The principle demos. */
export const PrincipleDemos = () => {
  const [notice, setNotice] = useState(true);
  return (
    <div className="flex flex-col gap-4">
      <ScrollPeek label="Projects">
        {PROJECTS.map((name) => (
          <Card key={name}>
            <p className="font-medium">{name}</p>
            <p className="text-muted-fg text-sm">The next card peeks at the edge.</p>
          </Card>
        ))}
      </ScrollPeek>
      <SetupChecklist
        storageKey="gallery-setup-hidden"
        steps={[
          { id: "a", label: "shell.setup.steps.invite", href: "/settings", done: true },
          { id: "b", label: "shell.setup.steps.secure", href: "/settings", done: false },
          { id: "c", label: "shell.setup.steps.record", href: "/records", done: false },
        ]}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <EmptyMessage
            kind="first-run"
            title="No invoices yet"
            body="Invoices you send show here."
            action={<span className="text-sm">New invoice</span>}
          />
        </Card>
        <Card>
          <EmptyMessage kind="no-matches" title="No matches" onClear={() => {}} />
        </Card>
        <Card>
          <EmptyMessage kind="cleared" title="All done" body="Nothing left to review." />
        </Card>
        <Card>
          <EmptyMessage kind="error" title="Could not load" onRetry={() => {}} />
        </Card>
      </div>
      {notice && (
        <InlineNotice tone="warning" title="Quota at 90%" onDismiss={() => setNotice(false)}>
          Uploads stop at 100%.
        </InlineNotice>
      )}
      <InlineNotice tone="danger" title="Card declined">
        Update the card to keep the plan.
      </InlineNotice>
    </div>
  );
};

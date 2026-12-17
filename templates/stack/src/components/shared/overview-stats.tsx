/**
 * @file overview-stats.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample stat cards for the overview page. Swap the data for real queries.
 * @whererun [SERVER]
 */

import { Card } from "@/components/shared/card";

const STATS = [
  { label: "Active users", value: "1,204", change: "+4.2%" },
  { label: "Requests today", value: "38,910", change: "+1.1%" },
  { label: "Error rate", value: "0.12%", change: "-0.03%" },
];

/** Three stat cards: muted label, large value, accent for the one thing to notice. */
export const OverviewStats = async () => (
  <div className="grid gap-4 md:grid-cols-3">
    {STATS.map((stat) => (
      <Card key={stat.label}>
        <p className="text-muted-fg text-sm">{stat.label}</p>
        <p className="text-xl font-semibold tabular-nums">{stat.value}</p>
        <p className="concentric bg-secondary text-accent w-fit px-2 text-xs">{stat.change}</p>
      </Card>
    ))}
  </div>
);

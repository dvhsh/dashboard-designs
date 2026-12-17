/**
 * @file overview-stats.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample stat cards for the overview page. Swap the data for real queries.
 * @whererun [SERVER]
 */

import { Card } from "@/components/shared/card";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Stagger } from "@/components/shared/motion/stagger";

const STATS = [
  { label: "Active users", value: 1204, decimals: 0, suffix: "", change: "+4.2%" },
  { label: "Requests today", value: 38910, decimals: 0, suffix: "", change: "+1.1%" },
  { label: "Error rate", value: 0.12, decimals: 2, suffix: "%", change: "-0.03%" },
];

/** Three stat cards that rise in turn; values count up; accent marks the one thing to notice. */
export const OverviewStats = async () => (
  <Stagger className="grid gap-4 md:grid-cols-3">
    {STATS.map((stat) => (
      <Card key={stat.label}>
        <p className="text-muted-fg text-sm">{stat.label}</p>
        <p className="text-xl font-semibold">
          <AnimatedNumber value={stat.value} decimals={stat.decimals} suffix={stat.suffix} />
        </p>
        <p className="concentric bg-secondary text-accent w-fit px-2 text-xs">{stat.change}</p>
      </Card>
    ))}
  </Stagger>
);

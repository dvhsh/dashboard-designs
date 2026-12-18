/**
 * @file overview-stats.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Sample stat cards for the overview page. Swap the data for real queries.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { Card } from "@/components/shared/card";
import { Sparkline } from "@/components/shared/charts/sparkline";
import { AnimatedNumber } from "@/components/shared/motion/animated-number";
import { Stagger } from "@/components/shared/motion/stagger";
import { getStats } from "@/lib/sample/stats";

/** Three stat cards that rise in turn; values count up; accent marks the one thing to notice. */
export const OverviewStats = async () => {
  const t = await getTranslations();
  const stats = await getStats();
  return (
    <Stagger className="grid gap-4 md:grid-cols-3">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <p className="text-muted-fg text-sm">{t(stat.label)}</p>
          <p className="text-xl font-semibold">
            <AnimatedNumber value={stat.value} decimals={stat.decimals} suffix={stat.suffix} />
          </p>
          <p className="concentric bg-secondary text-secondary-fg w-fit px-2 text-xs">
            {stat.change}
          </p>
          <Sparkline data={stat.trend} />
        </Card>
      ))}
    </Stagger>
  );
};

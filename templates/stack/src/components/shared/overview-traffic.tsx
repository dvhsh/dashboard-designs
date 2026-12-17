/**
 * @file overview-traffic.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The overview's traffic chart: visits and returning visitors over the last thirty days.
 * @whererun [SERVER]
 */

import { Card } from "@/components/shared/card";
import { AreaChart } from "@/components/shared/charts/area-chart";
import { getTraffic } from "@/lib/sample/traffic";

/** Two series on one area chart, with a legend, a summary and the data behind Show data. */
export const OverviewTraffic = async () => (
  <Card>
    <AreaChart
      title="Traffic, last 30 days"
      data={await getTraffic()}
      xKey="day"
      xFormat="day"
      series={["visits", "returning"]}
      labels={{ returning: "Returning visitors" }}
      format="compact"
    />
  </Card>
);

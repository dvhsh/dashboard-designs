/**
 * @file webhooks-body.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The request-time part of /settings/webhooks: the active workspace's endpoints and their latest deliveries.
 * @whererun [SERVER]
 */

import { getTranslations } from "next-intl/server";
import { Card } from "@/components/shared/card";
import { WebhooksManage } from "@/components/webhooks/webhooks-manage";
import { getAuth } from "@/lib/auth/auth";
import { requirePageUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { listDeliveries, listEndpoints } from "@/lib/webhooks/endpoints";

/** The body; owners and admins only. */
export const WebhooksBody = async () => {
  const actor = await requirePageUser("/settings/webhooks");
  const t = await getTranslations("webhooks");
  const deps = {
    auth: await getAuth(),
    db: await getDb(),
    production: env.NODE_ENV === "production",
  };
  const endpoints = await listEndpoints(actor, deps).catch((error: unknown) => {
    // Only "not an owner or admin here" is an answer; anything else is a real failure.
    if (error instanceof AppError && error.code === "FORBIDDEN") return null;
    throw error;
  });
  if (!endpoints)
    return (
      <Card>
        <p className="text-sm">{t("errors.role")}</p>
      </Card>
    );
  const withDeliveries = await Promise.all(
    endpoints.map(async (e) => ({
      ...e,
      deliveries: (await listDeliveries(actor, e.id, deps)).slice(0, 10).map((d) => ({
        id: d.id,
        event: d.event,
        status: d.status,
        attempts: d.attempts,
        lastStatus: d.lastStatus,
        lastError: d.lastError,
        createdAt: d.createdAt,
      })),
    })),
  );
  return <WebhooksManage endpoints={withDeliveries} />;
};

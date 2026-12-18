/**
 * @file webhooks-manage.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Webhook settings controls: add an endpoint (its secret shown once), turn on or off, rotate, test, delete, and each endpoint's latest deliveries with Resend.
 * @whererun [CLIENT]
 */

"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import {
  createEndpointAction,
  deleteEndpointAction,
  redeliverAction,
  rotateSecretAction,
  sendTestAction,
  setEnabledAction,
} from "@/app/[locale]/(dashboard)/settings/webhooks/actions";
import { Card } from "@/components/shared/card";
import { CopyButton } from "@/components/shared/copy-button";
import { Press } from "@/components/shared/motion/press";
import { SubmitButton } from "@/components/shared/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "@/i18n/navigation";
import { useText } from "@/i18n/use-text";
import { WEBHOOK_EVENTS } from "@/lib/webhooks/events";
import type { WebhookState } from "@/lib/webhooks/state";

type Delivery = {
  id: string;
  event: string;
  status: string;
  attempts: number;
  lastStatus: number | null;
  lastError: string | null;
  createdAt: string;
};
type Endpoint = {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
  deliveries: Delivery[];
};

/** The controls. */
export const WebhooksManage = ({ endpoints }: { endpoints: Endpoint[] }) => {
  const t = useTranslations("webhooks");
  const text = useText();
  const [made, create] = useActionState(createEndpointAction, {});
  const [shown, setShown] = useState<WebhookState>({});
  const secret = shown.secret ?? made.secret;
  const error = shown.error ?? made.error;
  const statuses = { ok: t("status.ok"), pending: t("status.pending"), failed: t("status.failed") };

  const router = useRouter();

  // A change refetches the server data in place; client state (a new secret) stays on screen.
  const act = async (work: Promise<WebhookState>) => {
    const state = await work;
    setShown(state);
    if (state.ok) router.refresh();
  };
  useEffect(() => {
    if (made.ok) router.refresh();
  }, [made, router]);

  return (
    <>
      {secret ? (
        <Card>
          <p className="text-sm font-medium">{t("secretOnce")}</p>
          <code className="text-sm break-all">{secret}</code>
          <CopyButton value={secret} />
        </Card>
      ) : null}
      {error ? <p className="text-danger text-sm">{text(error)}</p> : null}
      <Card>
        <h2 className="font-semibold">{t("add")}</h2>
        <form action={create} className="flex flex-col gap-2">
          <Label htmlFor="wh-url">{t("url")}</Label>
          <Input id="wh-url" name="url" type="url" required />
          <fieldset className="flex flex-col gap-1">
            <legend className="text-sm">{t("events")}</legend>
            {WEBHOOK_EVENTS.map((e) => (
              <div key={e} className="flex items-center gap-2 text-sm">
                <Checkbox
                  id={`wh-${e}`}
                  name="events"
                  value={e}
                  defaultChecked={e === "project.created"}
                />
                <Label htmlFor={`wh-${e}`}>{e}</Label>
              </div>
            ))}
          </fieldset>
          <SubmitButton pendingLabel={t("saving")}>{t("create")}</SubmitButton>
        </form>
      </Card>
      {endpoints.map((e) => (
        <Card key={e.id}>
          <h2 className="font-semibold break-all">{e.url}</h2>
          <p className="text-muted-fg text-sm">
            {e.events.join(", ")} · {e.enabled ? t("on") : t("off")}
          </p>
          <div className="flex flex-wrap gap-2 text-sm">
            <Press
              className="concentric border px-2 py-px"
              onClick={() => void act(setEnabledAction(e.id, !e.enabled))}
            >
              {e.enabled ? t("turnOff") : t("turnOn")}
            </Press>
            <Press
              className="concentric border px-2 py-px"
              onClick={() => void act(sendTestAction(e.id))}
            >
              {t("test")}
            </Press>
            <Press
              className="concentric border px-2 py-px"
              onClick={() => void act(rotateSecretAction(e.id))}
            >
              {t("rotate")}
            </Press>
            <Press
              className="concentric border-danger text-danger border px-2 py-px"
              onClick={() => void act(deleteEndpointAction(e.id))}
            >
              {t("delete")}
            </Press>
          </div>
          {e.deliveries.length > 0 ? (
            <ul className="flex flex-col gap-1 text-sm">
              {e.deliveries.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2 tabular-nums">
                  <span>{d.event}</span>
                  <span>{statuses[d.status as keyof typeof statuses] ?? d.status}</span>
                  <span className="text-muted-fg">
                    {t("attempts", { count: d.attempts })}
                    {d.lastStatus ? ` · ${d.lastStatus}` : ""}
                    {d.lastError ? ` · ${d.lastError}` : ""}
                  </span>
                  {d.status !== "pending" ? (
                    <Press
                      className="text-muted-fg"
                      onClick={() => void act(redeliverAction(d.id))}
                    >
                      {t("resend")}
                    </Press>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-fg text-sm">{t("noDeliveries")}</p>
          )}
        </Card>
      ))}
    </>
  );
};

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const DEVICE_ID = "ESP32-EG-01";

export const setRelay = createServerFn({ method: "POST" })
  .inputValidator((d: { relayOn: boolean; manualOverride?: boolean }) =>
    z
      .object({ relayOn: z.boolean(), manualOverride: z.boolean().optional() })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    await supabaseAdmin
      .from("device_commands")
      .update({
        relay_on: data.relayOn,
        manual_override: data.manualOverride ?? true,
        updated_at: new Date().toISOString(),
      })
      .eq("device_id", DEVICE_ID);
    await supabaseAdmin.from("events").insert({
      device_id: DEVICE_ID,
      severity: data.relayOn ? "info" : "warning",
      kind: "relay",
      message: data.relayOn
        ? "Relais activé depuis le tableau de bord"
        : "Coupure d'urgence déclenchée depuis le tableau de bord",
    });
    return { ok: true };
  });

export const updateThresholds = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      maxVoltage?: number;
      minVoltage?: number;
      maxCurrent?: number;
      maxPower?: number;
      pricePerKwh?: number;
      autoCutoffEnabled?: boolean;
    }) =>
      z
        .object({
          maxVoltage: z.number().min(50).max(500).optional(),
          minVoltage: z.number().min(50).max(500).optional(),
          maxCurrent: z.number().min(0.1).max(100).optional(),
          maxPower: z.number().min(10).max(50000).optional(),
          pricePerKwh: z.number().min(0).max(100).optional(),
          autoCutoffEnabled: z.boolean().optional(),
        })
        .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    await supabaseAdmin
      .from("thresholds")
      .update({
        updated_at: new Date().toISOString(),
        ...(data.maxVoltage != null && { max_voltage: data.maxVoltage }),
        ...(data.minVoltage != null && { min_voltage: data.minVoltage }),
        ...(data.maxCurrent != null && { max_current: data.maxCurrent }),
        ...(data.maxPower != null && { max_power: data.maxPower }),
        ...(data.pricePerKwh != null && { price_per_kwh: data.pricePerKwh }),
        ...(data.autoCutoffEnabled != null && {
          auto_cutoff_enabled: data.autoCutoffEnabled,
        }),
      })
      .eq("device_id", DEVICE_ID);
    await supabaseAdmin.from("events").insert({
      device_id: DEVICE_ID,
      severity: "info",
      kind: "threshold",
      message: "Seuils de sécurité mis à jour",
    });
    return { ok: true };
  });

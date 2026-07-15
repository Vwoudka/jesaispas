import { createFileRoute } from "@tanstack/react-router";

// GET /api/public/device/command/:deviceId
// The ESP32 polls this to receive relay state, manual override, and thresholds.
export const Route = createFileRoute("/api/public/device/command/$deviceId")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const apiKey = process.env.DEVICE_API_KEY;
        if (!apiKey)
          return new Response(JSON.stringify({ error: "server_misconfigured" }), {
            status: 500,
          });
        if (request.headers.get("x-api-key") !== apiKey) {
          return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
          });
        }
        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );
        const { data: cmd } = await supabaseAdmin
          .from("device_commands")
          .select("*")
          .eq("device_id", params.deviceId)
          .maybeSingle();
        const { data: th } = await supabaseAdmin
          .from("thresholds")
          .select("*")
          .eq("device_id", params.deviceId)
          .maybeSingle();

        return new Response(
          JSON.stringify({
            relayOn: cmd?.relay_on ?? true,
            manualOverride: cmd?.manual_override ?? false,
            thresholds: th
              ? {
                  maxVoltage: th.max_voltage,
                  minVoltage: th.min_voltage,
                  maxCurrent: th.max_current,
                  maxPower: th.max_power,
                  autoCutoffEnabled: th.auto_cutoff_enabled,
                }
              : undefined,
          }),
          { headers: { "content-type": "application/json" } },
        );
      },
    },
  },
});

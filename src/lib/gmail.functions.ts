import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getGmailStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { getConnectionForUser, GMAIL_CONNECTOR } = await import("./appUserConnections.server");
    const c = await getConnectionForUser(context.userId, GMAIL_CONNECTOR);
    return { connected: !!c && !c.reconnectRequired, reconnectRequired: !!c?.reconnectRequired };
  });

export const startGmailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const clientKey = process.env["GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY"];
    if (!clientKey) throw new Error("Gmail connection is not set up yet.");
    const { authorizeAppUserOAuth } = await import("@/integrations/lovable/appUserConnector");
    const { GATEWAY_BASE_URL, GMAIL_CONNECTOR, GMAIL_SCOPES } = await import("./appUserConnections.server");
    const request = getRequest();
    const url = new URL(request.url);
    const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL("/api/oauth/google/return", sandboxHost ? `https://${sandboxHost}` : url.origin).toString();
    const { authorizationUrl } = await authorizeAppUserOAuth({ gatewayBaseUrl: GATEWAY_BASE_URL, connectorId: GMAIL_CONNECTOR, appUserId: context.userId, clientAPIKey: clientKey, returnUrl, credentialsConfiguration: { scopes: GMAIL_SCOPES } });
    return { authorizationUrl };
  });

export const completeGmailConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ code: z.string().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { exchangeAppUserOAuthCode } = await import("@/integrations/lovable/appUserConnector");
    const { GATEWAY_BASE_URL, GMAIL_CONNECTOR, saveConnectionKeyForUser } = await import("./appUserConnections.server");
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(GATEWAY_BASE_URL, data.code);
    if (connectorId !== GMAIL_CONNECTOR) throw new Error("Connection returned the wrong service");
    await saveConnectionKeyForUser(context.userId, connectorId, connectionAPIKey);
    return { ok: true };
  });

export const disconnectGmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { disconnectAppUser } = await import("@/integrations/lovable/appUserConnector");
    const m = await import("./appUserConnections.server");
    const c = await m.getConnectionForUser(context.userId, m.GMAIL_CONNECTOR);
    if (c) {
      try { await disconnectAppUser({ gatewayBaseUrl: m.GATEWAY_BASE_URL, connectionAPIKey: c.key, connectorId: m.GMAIL_CONNECTOR }); } catch (e) { console.error("gmail disconnect", e instanceof Error ? e.message : e); }
      await m.deleteConnection(context.userId, m.GMAIL_CONNECTOR);
    }
    return { ok: true };
  });

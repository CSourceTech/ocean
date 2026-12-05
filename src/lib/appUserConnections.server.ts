import { decryptConnectionKey, encryptConnectionKey } from "./connectionKeyCrypto.server";

export const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
export const GMAIL_CONNECTOR = "google_mail";
export const GMAIL_SCOPES = ["https://www.googleapis.com/auth/userinfo.email", "https://www.googleapis.com/auth/gmail.send"];

async function admin() { return (await import("@/integrations/supabase/client.server")).supabaseAdmin; }

export async function saveConnectionKeyForUser(userId: string, connectorId: string, key: string) {
  const { error } = await (await admin()).from("app_user_connections").upsert(
    { user_id: userId, connector_id: connectorId, connection_key_ciphertext: encryptConnectionKey(key), reconnect_required: false, updated_at: new Date().toISOString() },
    { onConflict: "user_id,connector_id" },
  );
  if (error) throw error;
}
export async function getConnectionForUser(userId: string, connectorId: string) {
  const { data, error } = await (await admin()).from("app_user_connections").select("connection_key_ciphertext,reconnect_required").eq("user_id", userId).eq("connector_id", connectorId).maybeSingle();
  if (error) throw error;
  return data ? { key: decryptConnectionKey(data.connection_key_ciphertext), reconnectRequired: data.reconnect_required } : null;
}
export async function markReconnectRequired(userId: string, connectorId: string) {
  await (await admin()).from("app_user_connections").update({ reconnect_required: true }).eq("user_id", userId).eq("connector_id", connectorId);
}
export async function deleteConnection(userId: string, connectorId: string) {
  await (await admin()).from("app_user_connections").delete().eq("user_id", userId).eq("connector_id", connectorId);
}

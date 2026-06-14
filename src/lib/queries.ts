import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";

export async function getApiKeys() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("api_keys")
    .select("*, social_accounts(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getSocialAccounts() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("social_accounts")
    .select("*, api_key_id, api_keys!inner(label)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getPosts(status?: string) {
  const { supabase, user } = await requireUser();
  let q = supabase
    .from("posts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data } = await q;
  return data ?? [];
}

export async function getConversations() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", user.id)
    .order("last_message_at", { ascending: false, nullsFirst: false });
  return data ?? [];
}

export async function getComments() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("comments")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getContacts() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("contacts")
    .select("*")
    .eq("user_id", user.id)
    .order("last_interaction_at", { ascending: false });
  return data ?? [];
}

export async function getBroadcasts() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("broadcasts")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getKnowledgeBase() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("knowledge_base")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getAISettings() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("ai_settings")
    .select("*")
    .eq("user_id", user.id)
    .single();
  return data;
}

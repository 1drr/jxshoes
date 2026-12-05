/**
 * Supabase-backed auth + users + media repositories (engine baseline).
 *
 * auth: the browser-side session flows (anon client) plus the server-side
 * bearer verification used by API routes (service client). G2 replaces this
 * with the own-session implementation (D1 users/sessions, HttpOnly cookies).
 *
 * users: admin team management via the service client.
 *
 * media: the private product-images bucket operations. G2 replaces this
 * with R2 object routes.
 */
import { supabase } from "@/integrations/supabase/client";
import type { AppRole, AuthRepository, MediaRepository, SessionInfo, UsersRepository } from "../types";
import { BUCKET } from "./catalog";

function toSessionInfo(
  session: { user: { id: string; email?: string | null } | null; access_token?: string } | null,
): SessionInfo | null {
  if (!session?.user) return null;
  return {
    userId: session.user.id,
    email: session.user.email ?? null,
    accessToken: session.access_token ?? null,
  };
}

export function supabaseAuthRepository(): AuthRepository {
  return {
    async getSession() {
      const { data } = await supabase.auth.getSession();
      return toSessionInfo(data.session ?? null);
    },

    async signIn(email, password) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const info = toSessionInfo(data.session ?? null);
      if (!info) throw new Error("Sign-in succeeded but no session was returned.");
      return info;
    },

    async signOut() {
      await supabase.auth.signOut();
    },

    onAuthStateChange(callback) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        callback(toSessionInfo(session ?? null));
      });
      return () => data.subscription.unsubscribe();
    },

    async hasRole(userId, role: AppRole) {
      const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: role });
      return Boolean(data);
    },

    async getUserFromToken(token) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (error || !data.user) return null;
      return { userId: data.user.id, email: data.user.email ?? null, accessToken: null };
    },
  };
}

export function supabaseUsersRepository(): UsersRepository {
  return {
    async listTeam() {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const [list, rolesRes] = await Promise.all([
        supabaseAdmin.auth.admin.listUsers({ perPage: 200 }),
        supabaseAdmin.from("user_roles").select("user_id, role"),
      ]);
      if (list.error) throw list.error;
      const roleMap = new Map(
        (rolesRes.data ?? []).map((r: { user_id: string; role: string }) => [r.user_id, r.role]),
      );
      return (list.data.users ?? []).map((u) => ({
        id: u.id,
        email: u.email ?? null,
        fullName: (u.user_metadata?.full_name as string | undefined) ?? "",
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        role: (roleMap.get(u.id) as AppRole | undefined) ?? "user",
      }));
    },

    async createTeamUser(email, password, fullName, role: AppRole) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
      if (error) throw error;
      if (!data.user) throw new Error("User creation failed.");
      // Insert the role directly (service key); set_user_role RPC needs a JWT.
      const { error: roleError } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: data.user.id, role });
      if (roleError) throw roleError;
      return { id: data.user.id, email: data.user.email ?? null };
    },

    async setUserRole(userId, role: AppRole) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.rpc("set_user_role", {
        _user_id: userId,
        _role: role,
      });
      if (error) throw error;
    },
  };
}

export function supabaseMediaRepository(): MediaRepository {
  return {
    async listStorage(limit) {
      const { data, error } = await supabase.storage.from(BUCKET).list("", {
        limit,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error) throw error;
      return (data ?? [])
        .filter((f) => f.name && f.metadata)
        .map((f) => ({ name: f.name, size: f.metadata?.size ?? 0 }));
    },

    async createSignedUrls(paths, expiresInSeconds) {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(paths, expiresInSeconds);
      if (error) throw error;
      const map = new Map<string, string>();
      for (const s of data ?? []) {
        if (s.path && s.signedUrl) map.set(s.path, s.signedUrl);
      }
      return map;
    },

    async createSignedUrl(path, expiresInSeconds) {
      const { data } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path, expiresInSeconds);
      return data?.signedUrl ?? null;
    },

    async removeStorage(paths) {
      const { error } = await supabase.storage.from(BUCKET).remove(paths);
      if (error) throw error;
    },
  };
}

import type { AuthService } from "@/Services/contracts";
import type { AuthSession, UserProfile } from "@/Models/domain";
import { supabase } from "@/Services/supabase/client";

const ensureClient = () => {
  if (!supabase) {
    throw new Error("Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_* env vars.");
  }

  return supabase;
};

const toUserProfile = async (userId: string, fallbackEmail?: string, fallbackName?: string) => {
  const client = ensureClient();
  const { data } = await client.from("profiles").select("*").eq("id", userId).single();

  return {
    id: userId,
    name: data?.name ?? fallbackName ?? "InteriorVision User",
    email: data?.email ?? fallbackEmail ?? "",
    avatarUrl: data?.avatar_url ?? undefined,
    createdAt: data?.created_at ?? new Date().toISOString(),
  } satisfies UserProfile;
};

export class SupabaseAuthService implements AuthService {
  async getCurrentSession(): Promise<AuthSession | null> {
    const client = ensureClient();
    const {
      data: { session },
    } = await client.auth.getSession();

    if (!session?.user) {
      return null;
    }

    const profile = await toUserProfile(
      session.user.id,
      session.user.email,
      String(session.user.user_metadata?.name ?? ""),
    );

    return {
      user: profile,
      accessToken: session.access_token,
    };
  }

  async signIn(input: { email: string; password: string }): Promise<AuthSession> {
    const client = ensureClient();
    const { data, error } = await client.auth.signInWithPassword(input);
    if (error || !data.session) {
      throw new Error(error?.message ?? "Unable to sign in.");
    }

    const profile = await toUserProfile(data.user.id, data.user.email, data.user.user_metadata.name);
    return {
      user: profile,
      accessToken: data.session.access_token,
    };
  }

  async signUp(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthSession> {
    const client = ensureClient();
    const { data, error } = await client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          name: input.name,
        },
      },
    });

    if (error || !data.user) {
      throw new Error(error?.message ?? "Unable to create the account.");
    }

    await client.from("profiles").upsert({
      id: data.user.id,
      name: input.name,
      email: input.email.toLowerCase(),
      created_at: new Date().toISOString(),
    });

    return {
      user: await toUserProfile(data.user.id, data.user.email, input.name),
      accessToken: data.session?.access_token ?? "",
    };
  }

  async resetPassword(email: string) {
    const client = ensureClient();
    const { error } = await client.auth.resetPasswordForEmail(email);
    if (error) {
      throw new Error(error.message);
    }
  }

  async signOut() {
    const client = ensureClient();
    const { error } = await client.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  }

  async updateProfile(input: Partial<Pick<UserProfile, "name" | "avatarUrl">>) {
    const session = await this.getCurrentSession();
    if (!session) {
      throw new Error("No active session found.");
    }

    const client = ensureClient();
    const nextName = input.name?.trim();
    if (input.name !== undefined && !nextName) {
      throw new Error("Name is required.");
    }

    const { error: authError } = await client.auth.updateUser({
      data: {
        name: nextName ?? session.user.name,
      },
    });

    if (authError) {
      throw new Error(authError.message);
    }

    const { error } = await client.from("profiles").upsert({
      id: session.user.id,
      name: nextName ?? session.user.name,
      email: session.user.email,
      avatar_url: input.avatarUrl ?? session.user.avatarUrl,
      created_at: session.user.createdAt,
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      ...session.user,
      ...input,
      name: nextName ?? session.user.name,
    };
  }
}

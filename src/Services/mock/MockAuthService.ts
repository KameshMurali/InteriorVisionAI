import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

import type { AuthService } from "@/Services/contracts";
import type { AuthSession, UserProfile } from "@/Models/domain";
import { createId } from "@/Utilities/id";
import { sampleUser } from "@/Resources/Assets/sampleData";

const USERS_KEY = "ivai.mock.users";
const SESSION_KEY = "ivai.mock.session.userId";

interface StoredUser extends UserProfile {
  password: string;
}

const seedDemoUser = async () => {
  const existing = await AsyncStorage.getItem(USERS_KEY);
  if (existing) {
    return JSON.parse(existing) as StoredUser[];
  }

  const demo = sampleUser();
  const users: StoredUser[] = [{ ...demo, password: "password123" }];
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  return users;
};

const loadUsers = async () => seedDemoUser();

const saveUsers = async (users: StoredUser[]) =>
  AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));

export class MockAuthService implements AuthService {
  async getCurrentSession(): Promise<AuthSession | null> {
    const users = await loadUsers();
    const sessionUserId = await SecureStore.getItemAsync(SESSION_KEY);
    if (!sessionUserId) {
      return null;
    }

    const user = users.find((entry) => entry.id === sessionUserId);
    if (!user) {
      return null;
    }

    return {
      user,
      accessToken: `mock-token-${user.id}`,
    };
  }

  async signIn(input: { email: string; password: string }): Promise<AuthSession> {
    const users = await loadUsers();
    const match = users.find(
      (user) =>
        user.email.toLowerCase() === input.email.toLowerCase() &&
        user.password === input.password,
    );

    if (!match) {
      throw new Error("Invalid email or password.");
    }

    await SecureStore.setItemAsync(SESSION_KEY, match.id);

    return {
      user: match,
      accessToken: `mock-token-${match.id}`,
    };
  }

  async signUp(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthSession> {
    const users = await loadUsers();
    const exists = users.some(
      (user) => user.email.toLowerCase() === input.email.toLowerCase(),
    );

    if (exists) {
      throw new Error("An account with that email already exists.");
    }

    const user: StoredUser = {
      id: createId("user"),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      password: input.password,
      createdAt: new Date().toISOString(),
    };

    await saveUsers([...users, user]);
    await SecureStore.setItemAsync(SESSION_KEY, user.id);

    return {
      user,
      accessToken: `mock-token-${user.id}`,
    };
  }

  async resetPassword(email: string) {
    const users = await loadUsers();
    const exists = users.some((user) => user.email.toLowerCase() === email.toLowerCase());
    if (!exists) {
      throw new Error("We couldn't find an account with that email.");
    }
  }

  async signOut() {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  }

  async updateProfile(input: Partial<Pick<UserProfile, "name" | "avatarUrl">>) {
    const users = await loadUsers();
    const sessionUserId = await SecureStore.getItemAsync(SESSION_KEY);
    if (!sessionUserId) {
      throw new Error("No active session found.");
    }

    const nextName = input.name?.trim();
    if (input.name !== undefined && !nextName) {
      throw new Error("Name is required.");
    }

    const nextUsers = users.map((user) =>
      user.id === sessionUserId
        ? {
            ...user,
            ...input,
            name: nextName ?? user.name,
          }
        : user,
    );
    await saveUsers(nextUsers);

    const updatedUser = nextUsers.find((user) => user.id === sessionUserId);
    if (!updatedUser) {
      throw new Error("Unable to update the current profile.");
    }

    return updatedUser;
  }
}

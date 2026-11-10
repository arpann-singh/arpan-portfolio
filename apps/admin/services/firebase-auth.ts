import * as SecureStore from 'expo-secure-store';
import {
  decryptE2EEPayload,
  deriveChannelKey,
  encryptE2EEPayload,
  isE2EEEnvelope,
} from './contracts';
import { resolveAdminEnv } from './env';

const AUTH_STORAGE_KEY = 'studio.firebase.auth_session';
const AUTH_VAULT_CONTEXT = 'studio-mobile-auth-vault-v1';

export interface FirebaseUser {
  uid: string;
  email: string;
  displayName?: string | null;
  idToken: string;
  refreshToken: string;
  expiresAt: number; // Unix ms
}

export interface FirebaseAuthResponse {
  localId: string;
  email: string;
  displayName?: string;
  idToken: string;
  refreshToken: string;
  expiresIn: string;
}

type AuthListener = (user: FirebaseUser | null) => void;

class FirebaseAuthClient {
  private currentUser: FirebaseUser | null = null;
  private listeners: Set<AuthListener> = new Set();
  private isInitialized = false;

  private get apiKey(): string {
    const envState = resolveAdminEnv();
    if (envState.ok && envState.env.EXPO_PUBLIC_FIREBASE_API_KEY) {
      return envState.env.EXPO_PUBLIC_FIREBASE_API_KEY;
    }
    return 'AIzaSyDyUbef_MaeQrOmUl6RHS0cFGYhA3CdvBQ';
  }

  private get vaultKey(): string {
    const envState = resolveAdminEnv();
    const projectId = envState.ok ? envState.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID : 'portfolio-arpan';
    return deriveChannelKey(`${this.apiKey}:${projectId}:${AUTH_VAULT_CONTEXT}`);
  }

  public async init(): Promise<FirebaseUser | null> {
    if (this.isInitialized) {
      return this.currentUser;
    }
    try {
      const stored = await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
      if (stored) {
        const rawJson: unknown = JSON.parse(stored);
        const parsed: FirebaseUser = isE2EEEnvelope(rawJson)
          ? decryptE2EEPayload<FirebaseUser>(rawJson, this.vaultKey, {
              enforceReplayWindow: false,
            })
          : (rawJson as FirebaseUser);
        // If expired or expiring within 60s, refresh token
        if (Date.now() >= parsed.expiresAt - 60_000) {
          const refreshed = await this.refreshToken(parsed.refreshToken);
          if (refreshed) {
            this.currentUser = refreshed;
            await this.persist(refreshed);
          } else {
            await this.signOut();
          }
        } else {
          this.currentUser = parsed;
        }
      }
    } catch {
      this.currentUser = null;
    }
    this.isInitialized = true;
    this.notify();
    return this.currentUser;
  }

  public getCurrentUser(): FirebaseUser | null {
    return this.currentUser;
  }

  public onAuthStateChanged(listener: AuthListener): () => void {
    this.listeners.add(listener);
    listener(this.currentUser);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public async signInWithEmailAndPassword(
    email: string,
    pass: string,
  ): Promise<FirebaseUser> {
    const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${this.apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        password: pass,
        returnSecureToken: true,
      }),
    });

    const data = await response.json();

    if (!response.ok || data.error) {
      const msg = data.error?.message || 'Authentication failed';
      if (msg === 'INVALID_LOGIN_CREDENTIALS' || msg === 'EMAIL_NOT_FOUND' || msg === 'INVALID_PASSWORD') {
        throw new Error('Invalid email or password. Please check your credentials.');
      }
      if (msg === 'USER_DISABLED') {
        throw new Error('This administrator account has been disabled.');
      }
      if (msg === 'TOO_MANY_ATTEMPTS_TRY_LATER') {
        throw new Error('Too many failed attempts. Please wait a few moments and try again.');
      }
      throw new Error(`Firebase Auth error: ${msg}`);
    }

    const expiresInMs = parseInt(data.expiresIn || '3600', 10) * 1000;
    const user: FirebaseUser = {
      uid: data.localId,
      email: data.email,
      displayName: data.displayName || null,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + expiresInMs,
    };

    this.currentUser = user;
    await this.persist(user);
    this.notify();
    return user;
  }

  public async getIdToken(forceRefresh = false): Promise<string | null> {
    if (!this.currentUser) {
      return null;
    }
    if (forceRefresh || Date.now() >= this.currentUser.expiresAt - 60_000) {
      const refreshed = await this.refreshToken(this.currentUser.refreshToken);
      if (refreshed) {
        this.currentUser = refreshed;
        await this.persist(refreshed);
        return refreshed.idToken;
      }
      return null;
    }
    return this.currentUser.idToken;
  }

  public async signOut(): Promise<void> {
    this.currentUser = null;
    try {
      await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    this.notify();
  }

  private async refreshToken(refreshToken: string): Promise<FirebaseUser | null> {
    try {
      const url = `https://securetoken.googleapis.com/v1/token?key=${this.apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }).toString(),
      });
      if (!response.ok) {
        return null;
      }
      const data = await response.json();
      const expiresInMs = parseInt(data.expires_in || '3600', 10) * 1000;
      return {
        uid: data.user_id,
        email: this.currentUser?.email || '',
        displayName: this.currentUser?.displayName ?? null,
        idToken: data.id_token,
        refreshToken: data.refresh_token,
        expiresAt: Date.now() + expiresInMs,
      };
    } catch {
      return null;
    }
  }

  private async persist(user: FirebaseUser): Promise<void> {
    try {
      const envelope = encryptE2EEPayload(user, this.vaultKey);
      await SecureStore.setItemAsync(AUTH_STORAGE_KEY, JSON.stringify(envelope));
    } catch {
      // storage unavailable
    }
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.currentUser);
      } catch {
        // ignore listener error
      }
    }
  }
}

export const firebaseAuth = new FirebaseAuthClient();

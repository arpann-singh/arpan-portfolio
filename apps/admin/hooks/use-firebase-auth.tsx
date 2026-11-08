import React, { createContext, useContext, useEffect, useState } from 'react';
import { firebaseAuth, type FirebaseUser } from '@/services/firebase-auth';

export interface FirebaseAuthContextValue {
  user: FirebaseUser | null;
  isLoading: boolean;
  isDemoBypass: boolean;
  signIn: (email: string, pass: string) => Promise<FirebaseUser>;
  signOut: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  enableDemoBypass: () => void;
  disableDemoBypass: () => void;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [user, setUser] = useState<FirebaseUser | null>(firebaseAuth.getCurrentUser());
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoBypass, setIsDemoBypass] = useState<boolean>(() => {
    try {
      if (typeof globalThis !== 'undefined' && (globalThis as any).localStorage) {
        return (globalThis as any).localStorage.getItem('admin_demo_bypass') === 'true';
      }
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    let active = true;
    firebaseAuth.init().then((initialUser) => {
      if (active) {
        setUser(initialUser);
        setIsLoading(false);
      }
    });

    const unsubscribe = firebaseAuth.onAuthStateChanged((nextUser) => {
      if (active) {
        setUser(nextUser);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value: FirebaseAuthContextValue = {
    user,
    isLoading,
    isDemoBypass,
    signIn: async (email, pass) => {
      try {
        if (typeof globalThis !== 'undefined' && (globalThis as any).localStorage) {
          (globalThis as any).localStorage.removeItem('admin_demo_bypass');
        }
      } catch {
        // ignore
      }
      setIsDemoBypass(false);
      return firebaseAuth.signInWithEmailAndPassword(email, pass);
    },
    signOut: async () => {
      try {
        if (typeof globalThis !== 'undefined' && (globalThis as any).localStorage) {
          (globalThis as any).localStorage.removeItem('admin_demo_bypass');
        }
      } catch {
        // ignore
      }
      setIsDemoBypass(false);
      await firebaseAuth.signOut();
    },
    getIdToken: (forceRefresh) => firebaseAuth.getIdToken(forceRefresh),
    enableDemoBypass: () => {
      try {
        if (typeof globalThis !== 'undefined' && (globalThis as any).localStorage) {
          (globalThis as any).localStorage.setItem('admin_demo_bypass', 'true');
        }
      } catch {
        // ignore
      }
      setIsDemoBypass(true);
    },
    disableDemoBypass: () => {
      try {
        if (typeof globalThis !== 'undefined' && (globalThis as any).localStorage) {
          (globalThis as any).localStorage.removeItem('admin_demo_bypass');
        }
      } catch {
        // ignore
      }
      setIsDemoBypass(false);
    },
  };

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside <FirebaseAuthProvider>.');
  }
  return ctx;
}

'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser, logout, type AuthUser } from '@/lib/auth-client';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  sessionError: string | null;
  refresh: () => Promise<void>;
  setAuthenticatedUser: (user: AuthUser) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setSessionError(null);
    try {
      setUser(await getCurrentUser());
      setLoading(false);
    } catch {
      // A network/API failure is not proof that the visitor is unauthenticated.
      // Keep the session unresolved so protected pages do not redirect to login.
      setSessionError(
        'Não foi possível verificar sua sessão. Verifique sua conexão e tente novamente.',
      );
    }
  }, []);

  const setAuthenticatedUser = useCallback((authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setSessionError(null);
    setLoading(false);
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    setUser(null);
    setSessionError(null);
    setLoading(false);
    router.replace('/login');
  }, [router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        refresh,
        setAuthenticatedUser,
        signOut,
      }}
    >
      {children}
      {sessionError ? (
        <div className="session-error-banner" role="alert">
          <span>{sessionError}</span>
          <button onClick={() => void refresh()} type="button">
            Tentar novamente
          </button>
        </div>
      ) : null}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return context;
}

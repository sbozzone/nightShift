'use client';

import { useUser } from '@/firebase';
import { signInAnonymously, User } from 'firebase/auth';
import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useAuth as useFirebaseAuth } from '@/firebase';
import { Loader2 } from 'lucide-react';

interface AuthContextType {
  user: User | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { user, isUserLoading: loading, userError } = useUser();
  const auth = useFirebaseAuth();

  useEffect(() => {
    // If there's no user and we're done loading, attempt anonymous sign-in.
    if (!loading && !user && !userError) {
      signInAnonymously(auth).catch((error) => {
        // This error will be caught by the global error handler if it's a permission issue,
        // but we log it here for other potential sign-in problems.
        console.error('Anonymous sign-in failed during bootstrap:', error);
      });
    }
  }, [loading, user, userError, auth]);

  if (loading || (!user && !userError)) {
    return (
      <div className="flex h-svh w-full flex-col items-center justify-center bg-black text-primary">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If there's an error during the initial auth check, we can show an error UI.
  // For now, we'll just show the splash screen indefinitely to prevent a crash.
  if (userError) {
     console.error("Firebase auth error:", userError);
     return (
        <div className="flex h-svh w-full flex-col items-center justify-center bg-black text-primary">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

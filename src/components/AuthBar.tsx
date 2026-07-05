import { useEffect, useState } from 'react';
import { User, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { LogIn, LogOut, ShieldAlert, User as UserIcon } from 'lucide-react';

interface AuthBarProps {
  onTokenChange: (token: string | null) => void;
}

export default function AuthBar({ onTokenChange }: AuthBarProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const idToken = await currentUser.getIdToken();
          onTokenChange(idToken);
        } catch (error) {
          console.error('Failed to get Firebase token:', error);
          onTokenChange(null);
        }
      } else {
        onTokenChange(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [onTokenChange]);

  const handleSignIn = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error) {
      console.error('Sign-in error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setLoading(true);
      await signOut(auth);
    } catch (error) {
      console.error('Sign-out error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center space-x-2 text-slate-400 text-xs">
        <div className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
        <span>Authenticating...</span>
      </div>
    );
  }

  return (
    <div id="auth-bar" className="flex items-center space-x-4 bg-white border border-slate-200 rounded-xl px-4 py-2 shadow-sm">
      {user ? (
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-6 h-6 rounded-full border border-slate-200"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <UserIcon className="w-3.5 h-3.5 text-slate-500" />
              </div>
            )}
            <div className="text-left hidden sm:block">
              <p className="text-xs font-semibold text-slate-800">
                {user.displayName || 'Authorized User'}
              </p>
              <p className="text-[10px] text-slate-500 truncate max-w-[120px]">
                {user.email}
              </p>
            </div>
          </div>
          <button
            id="btn-signout"
            onClick={handleSignOut}
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-semibold transition duration-150 cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 text-amber-600 text-[11px] sm:text-xs font-medium">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>Guest Mode</span>
          </div>
          <button
            id="btn-signin"
            onClick={handleSignIn}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition duration-150 shadow-sm cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        </div>
      )}
    </div>
  );
}

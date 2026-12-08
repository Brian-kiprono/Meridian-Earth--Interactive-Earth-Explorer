import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, HardDrive, LogIn, LogOut, ShieldCheck, X } from 'lucide-react';
import { authService } from '@/src/services/authentication/AuthService';
import { isFirebaseConfigured } from '@/src/services/firebase/firebaseClient';
import { useExplorerStore } from '@/src/stores/useExplorerStore';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({ open, onClose }) => {
  const user = useExplorerStore((s) => s.user);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await authService.signInWithGoogle();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sign-in could not be completed. You can continue exploring in Local Device Mode.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    setError(null);
    try {
      await authService.signOut();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out right now.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
    >
      <div className="pointer-events-auto w-full max-w-md rounded-xl border border-slate-800 bg-[#0B0E17] p-5 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 id="account-modal-title" className="text-base font-semibold">
            Account & Cloud Synchronization
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {user ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
              <div className="flex items-center gap-3">
                {user.photoURL && (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full border border-emerald-500/40"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-100">
                    {user.displayName}
                  </div>
                  <div className="truncate text-xs text-slate-300">{user.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-300 pt-1">
                <Cloud className="h-3.5 w-3.5" />
                <span>Authenticated Cloud Mode active · Firestore owner-isolated</span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 bg-[#111827] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <HardDrive className="h-4 w-4" />
                <span>Currently in Local Device Mode</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                All planetary exploration, satellite layers, weather, measurement tools, and local bookmarks work without signing in. Sign in with Google to synchronize saved places, collections, and preferences across devices via Firebase.
              </p>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-[#07090E] p-3 text-[11px] text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <span>
              Your saved locations and collections are strictly isolated to your authenticated user ID by Firestore security rules. No other user can list or read your private records.
            </span>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            {user ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleSignOut()}
                className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{loading ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={loading || !isFirebaseConfigured}
                onClick={() => void handleSignIn()}
                className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>
                  {!isFirebaseConfigured
                    ? 'Firebase Not Configured'
                    : loading
                    ? 'Connecting...'
                    : 'Sign In with Google'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

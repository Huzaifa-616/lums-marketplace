import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { LayoutDashboard, LogOut, Plus, Search, Shield, Store, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function Navbar() {
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const isExplore = location.pathname === '/';
  const urlQuery = isExplore ? searchParams.get('q') ?? '' : '';
  const [draftQuery, setDraftQuery] = useState(urlQuery);

  useEffect(() => {
    setDraftQuery(isExplore ? urlQuery : '');
  }, [isExplore, urlQuery]);

  // Press `/` to focus search cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearchChange = (value: string) => {
    setDraftQuery(value);
    if (isExplore) {
      const next = new URLSearchParams(searchParams);
      if (value) next.set('q', value);
      else next.delete('q');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const val = draftQuery.trim();
    if (!isExplore) {
      navigate(val ? `/?q=${encodeURIComponent(val)}` : '/');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('Signed out of seller session.', 'info');
    if (location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/admin')) {
      navigate('/');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#222228]/90 bg-[#09090B]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand Lockup */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Store className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-sm font-bold tracking-tight text-[#F4F4F5]">
              LUMS<span className="text-emerald-400">.market</span>
            </span>
            <span className="hidden sm:block font-mono text-[10px] text-zinc-500 mt-0.5">
              CAMPUS DIRECTORY
            </span>
          </div>
        </Link>

        {/* Center Search Input (Desktop & Tablet) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex relative flex-1 max-w-md items-center"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-500" />
          <input
            ref={searchRef}
            type="search"
            value={draftQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search hoodies, brownies, Turnitin, printing..."
            aria-label="Search campus businesses"
            className="h-9 w-full rounded-xl border border-[#222228] bg-[#18181C] pl-9 pr-12 text-sm text-[#F4F4F5] placeholder:text-zinc-500 transition-colors focus:border-[#34343D] focus:bg-[#1C1C22] focus:outline-none"
          />
          {draftQuery ? (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="absolute right-2.5 rounded p-0.5 text-zinc-400 hover:text-zinc-200"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 rounded border border-[#2C2C35] bg-[#111114] px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">
              /
            </kbd>
          )}
        </form>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                    location.pathname.startsWith('/admin')
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                      : 'border-[#222228] bg-[#111114] text-amber-300 hover:border-amber-500/40'
                  }`}
                >
                  <Shield className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}

              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
                  location.pathname.startsWith('/dashboard')
                    ? 'border-[#34343D] bg-[#18181C] text-white'
                    : 'border-[#222228] bg-[#111114] text-zinc-300 hover:border-[#34343D] hover:text-white'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>

              <Link
                to="/dashboard/new"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">List Business</span>
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                title={`Sign out (${user.lums_email})`}
                aria-label="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#222228] bg-[#111114] text-zinc-400 transition-colors hover:border-[#34343D] hover:text-zinc-200"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth"
                className="hidden sm:inline-flex items-center rounded-xl border border-[#222228] bg-[#111114] px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-[#34343D] hover:text-white"
              >
                Seller Login
              </Link>
              <Link
                to="/auth"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#09090B] transition-colors hover:bg-zinc-200"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>List Your Business</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

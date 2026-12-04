import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf, LogOut, Menu, X } from 'lucide-react';
import { Button, Pill } from './ui';

const ROLE_LINKS = {
  DONOR: [
    { to: '/donor', label: 'My Dashboard', end: true },
    { to: '/donor/create', label: 'Donate Food' },
  ],
  NGO: [
    { to: '/ngo', label: 'Browse Available', end: true },
    { to: '/ngo/deliveries', label: 'My Deliveries' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', end: true },
    { to: '/admin/ngos', label: 'Verify NGOs' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/donations', label: 'All Donations' },
  ],
};

/**
 * Sticky editorial top navigation bar with role-aware links and accessible mobile drawer.
 */
export default function Navbar() {
  const { user, logout, isVerifiedNgo } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login');
  };

  const links = user ? ROLE_LINKS[user.role] || [] : [];
  const ngoStatus = user?.ngo_profile?.verification_status;

  const ngoVerificationPill =
    user?.role === 'NGO' ? (
      <Pill
        variant={
          isVerifiedNgo
            ? 'mint'
            : ngoStatus === 'REJECTED'
            ? 'danger'
            : 'warn'
        }
      >
        {isVerifiedNgo
          ? 'Verified NGO'
          : ngoStatus === 'REJECTED'
          ? 'Rejected'
          : 'Pending review'}
      </Pill>
    ) : null;

  return (
    <header className="sticky top-0 z-50 bg-paper/90 backdrop-blur-md border-b border-line">
      <nav
        aria-label="Primary navigation"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex items-center justify-between h-16 md:h-20 gap-4">
          {/* Left: Wordmark + icon */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center gap-2 text-ink font-extrabold text-xl tracking-tight rounded-full py-1 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
          >
            <span className="w-8 h-8 rounded-full bg-mint text-forest flex items-center justify-center">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>FoodShare</span>
          </Link>

          {/* Center: Role-aware desktop links */}
          {user && links.length > 0 && (
            <div className="hidden md:flex items-center gap-1">
              {links.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center min-h-[44px] px-4 rounded-full text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                      isActive
                        ? 'bg-mint text-forest'
                        : 'text-ink-soft hover:text-ink hover:bg-surface'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-2">
                  {ngoVerificationPill}
                  <Link
                    to="/profile"
                    title="View and edit profile"
                    className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-full text-sm font-semibold text-ink bg-surface border border-line hover:bg-mint/40 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                  >
                    <span className="max-w-[140px] truncate">{user.name}</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest">
                      {user.role}
                    </span>
                  </Link>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="hidden sm:inline-flex"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Logout</span>
                </Button>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center min-h-[44px] px-4 rounded-full text-sm font-semibold text-ink-soft hover:text-ink transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  Login
                </Link>
                <Button as={Link} to="/register" variant="primary" size="md">
                  Register
                </Button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-surface border border-line text-ink hover:bg-mint/40 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Drawer */}
        {mobileOpen && (
          <div
            id="mobile-nav-drawer"
            className="md:hidden border-t border-line py-4 space-y-2"
          >
            {user ? (
              <>
                <div className="flex items-center justify-between gap-2 px-2 pb-2">
                  <span className="text-sm font-bold text-ink truncate">{user.name}</span>
                  {ngoVerificationPill || <Pill variant="neutral">{user.role}</Pill>}
                </div>

                {links.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center min-h-[44px] px-4 rounded-2xl text-sm font-semibold transition ${
                        isActive
                          ? 'bg-mint text-forest'
                          : 'text-ink hover:bg-surface'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}

                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center min-h-[44px] px-4 rounded-2xl text-sm font-semibold transition ${
                      isActive
                        ? 'bg-mint text-forest'
                        : 'text-ink hover:bg-surface'
                    }`
                  }
                >
                  Profile
                </NavLink>

                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleLogout}
                    className="w-full"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Logout</span>
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <Button
                  as={Link}
                  to="/login"
                  variant="ghost"
                  onClick={() => setMobileOpen(false)}
                  className="w-full"
                >
                  Login
                </Button>
                <Button
                  as={Link}
                  to="/register"
                  variant="primary"
                  onClick={() => setMobileOpen(false)}
                  className="w-full"
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}

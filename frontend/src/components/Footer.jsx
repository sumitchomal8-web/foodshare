import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Dark rounded-top editorial footer shared across all routes.
 */
export default function Footer() {
  const { user } = useAuth();

  const workspaceHref =
    user?.role === 'DONOR'
      ? '/donor'
      : user?.role === 'NGO'
      ? '/ngo'
      : user?.role === 'ADMIN'
      ? '/admin'
      : '/register';

  const workspaceLabel = user ? 'Open dashboard' : 'Get started';

  return (
    <footer className="bg-ink text-white rounded-t-3xl mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/15">
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint rounded-full"
            >
              <Leaf className="w-5 h-5 text-mint" aria-hidden="true" />
              <span>FoodShare</span>
            </Link>
            <p className="text-sm text-white/75 leading-relaxed max-w-xs">
              Connecting people and kitchens with surplus food to verified NGOs for safe, timely distribution.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-mint">Platform</h2>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <Link to="/" className="hover:text-mint transition py-1 inline-block">
                  Home
                </Link>
              </li>
              <li>
                <Link to={workspaceHref} className="hover:text-mint transition py-1 inline-block">
                  {workspaceLabel}
                </Link>
              </li>
              {!user ? (
                <li>
                  <Link to="/login" className="hover:text-mint transition py-1 inline-block">
                    Sign in
                  </Link>
                </li>
              ) : (
                <li>
                  <Link to="/profile" className="hover:text-mint transition py-1 inline-block">
                    Account profile
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-mint">Project</h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Academic surplus food rescue coordination system with role-based access control and lifecycle tracking.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs text-white/60">
          <p>Built as a college project.</p>
          <p>FoodShare v1.0</p>
        </div>
      </div>
    </footer>
  );
}

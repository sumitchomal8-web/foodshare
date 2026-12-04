import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { Users, Utensils, ShieldCheck, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { Button, Card, Pill, SectionHeader, Skeleton } from '../../components/ui';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await api.admin.getStats();
        setStats(data);
      } catch (err) {
        setError(err.detail || 'Failed to load platform statistics');
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <Skeleton variant="text" lines={2} className="max-w-md" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger/10 border border-danger/25 text-sm text-danger font-medium"
        >
          {error}
        </div>
      </div>
    );
  }

  const { users, donations } = stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="Admin console"
        title="Platform overview"
        description="Live metrics across donations, active NGO verifications, and city-level completion totals."
      />

      {/* Pending NGO Alert Card */}
      {users?.pending_ngos > 0 && (
        <Card className="bg-warn border-warn-text/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-surface rounded-2xl text-warn-text">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-warn-text">
                {users.pending_ngos} NGO{users.pending_ngos > 1 ? 's' : ''} awaiting verification
              </h2>
              <p className="text-xs text-warn-text/85 mt-0.5">
                Review and approve organizations so they can start accepting surplus food.
              </p>
            </div>
          </div>
          <Button as={Link} to="/admin/ngos" variant="primary" size="md">
            <span>Review applications</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </Card>
      )}

      {/* Primary KPI Cards: dark for first, mint for others */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card variant="dark" className="space-y-2">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-mint">
              Total donations
            </span>
            <Utensils className="w-4 h-4 text-mint" aria-hidden="true" />
          </div>
          <p className="text-4xl font-extrabold text-white">{donations?.total || 0}</p>
          <p className="text-xs text-white/75">
            {donations?.completed || 0} completed ({donations?.completed_quantity || 0} units served)
          </p>
        </Card>

        <Card variant="mint" className="space-y-2">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-forest">
              Active listings
            </span>
            <CheckCircle2 className="w-4 h-4 text-forest" aria-hidden="true" />
          </div>
          <p className="text-4xl font-extrabold text-ink">{donations?.active || 0}</p>
          <p className="text-xs text-ink-soft">Available or in transit</p>
        </Card>

        <Card variant="mint" className="space-y-2">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-forest">
              Verified NGOs
            </span>
            <ShieldCheck className="w-4 h-4 text-forest" aria-hidden="true" />
          </div>
          <p className="text-4xl font-extrabold text-ink">{users?.verified_ngos || 0}</p>
          <p className="text-xs text-ink-soft">Active collection partners</p>
        </Card>

        <Card variant="mint" className="space-y-2">
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold uppercase tracking-wider text-forest">
              Registered donors
            </span>
            <Users className="w-4 h-4 text-forest" aria-hidden="true" />
          </div>
          <p className="text-4xl font-extrabold text-ink">{users?.donors || 0}</p>
          <p className="text-xs text-ink-soft">Businesses & individuals</p>
        </Card>
      </div>

      {/* Breakdown by Food Type */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink">Donations by food type</h2>
          <Pill variant="neutral">Breakdown</Pill>
        </div>
        {donations?.by_food_type && Object.keys(donations.by_food_type).length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {Object.entries(donations.by_food_type).map(([type, count]) => (
              <div
                key={type}
                className="bg-paper p-4 rounded-2xl text-center border border-line"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                  {type}
                </span>
                <p className="text-2xl font-extrabold text-ink mt-1">{count}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-soft">No donations recorded yet.</p>
        )}
      </Card>

      {/* Completed Impact by City */}
      {donations?.by_city && Object.keys(donations.by_city).length > 0 && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-ink">Completed impact by city</h2>
            <Pill variant="mint">Completed rescues</Pill>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(donations.by_city).map(([city, info]) => (
              <div
                key={city}
                className="bg-mint/45 p-4 rounded-2xl border border-forest/15 space-y-1"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-forest">
                  {city}
                </span>
                <p className="text-2xl font-extrabold text-ink">{info.quantity} units</p>
                <p className="text-xs text-ink-soft">
                  {info.count} completed donation{info.count === 1 ? '' : 's'}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quick Action Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Link to="/admin/ngos" className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest">
          <Card hover className="h-full space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink">NGO verifications</h3>
              <ArrowRight className="w-4 h-4 text-forest" aria-hidden="true" />
            </div>
            <p className="text-xs text-ink-soft leading-relaxed">
              Review pending applications and verify registrations.
            </p>
          </Card>
        </Link>

        <Link to="/admin/users" className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest">
          <Card hover className="h-full space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink">User management</h3>
              <ArrowRight className="w-4 h-4 text-forest" aria-hidden="true" />
            </div>
            <p className="text-xs text-ink-soft leading-relaxed">
              Inspect platform users, filter roles, and manage access.
            </p>
          </Card>
        </Link>

        <Link to="/admin/donations" className="block rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest">
          <Card hover className="h-full space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-ink">All platform donations</h3>
              <ArrowRight className="w-4 h-4 text-forest" aria-hidden="true" />
            </div>
            <p className="text-xs text-ink-soft leading-relaxed">
              Audit lifecycle histories, flagged pickups, and export CSV.
            </p>
          </Card>
        </Link>
      </div>
    </div>
  );
}

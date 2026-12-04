import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import ProofThumbnails from '../../components/ProofThumbnails';
import Pagination from '../../components/Pagination';
import { Utensils, Download } from 'lucide-react';
import { Button, EmptyState, SectionHeader, Skeleton, StatusBadge, formInputClass } from '../../components/ui';

export default function AdminDonations() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [foodTypeFilter, setFoodTypeFilter] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  const fetchDonations = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: targetPage, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (foodTypeFilter) params.food_type = foodTypeFilter;

      const res = await api.admin.getDonations(params);
      setDonations(res.items || []);
      setTotal(res.total ?? 0);
      setLimit(res.limit ?? 20);
      if (res.page) setPage(res.page);
    } catch (err) {
      setError(err.detail || 'Failed to fetch platform donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations(page);
  }, [statusFilter, foodTypeFilter, page]);

  const handleExportCsv = () => {
    const headers = ['ID', 'Title', 'FoodType', 'Quantity', 'Unit', 'City', 'Status', 'CreatedAt', 'ExpiresAt'];
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = donations.map((d) => [
      d.id,
      d.title,
      d.food_type,
      d.quantity,
      d.quantity_unit,
      d.pickup_address?.city || '',
      d.status,
      d.created_at,
      d.expires_at,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `foodshare-donations-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const visibleDonations = donations.filter(
    (d) => !flaggedOnly || d.flagged_for_review
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="Audit log"
        title="All platform donations"
        description="Inspect surplus listings across every status, review flagged pickups, and export CSV snapshots."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={handleExportCsv}
            disabled={donations.length === 0}
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter donations by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className={`${formInputClass} w-auto min-w-[160px]`}
        >
          <option value="">All statuses</option>
          <option value="AVAILABLE">Available</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="PICKED_UP">Picked up</option>
          <option value="DISTRIBUTED">Distributed</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
        </select>

        <select
          aria-label="Filter donations by food type"
          value={foodTypeFilter}
          onChange={(e) => {
            setFoodTypeFilter(e.target.value);
            setPage(1);
          }}
          className={`${formInputClass} w-auto min-w-[160px]`}
        >
          <option value="">All food types</option>
          <option value="COOKED">Cooked</option>
          <option value="PACKAGED">Packaged</option>
          <option value="RAW">Raw</option>
          <option value="BAKERY">Bakery</option>
          <option value="OTHER">Other</option>
        </select>

        <label className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-surface border border-line rounded-xl text-xs font-bold text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => {
              setFlaggedOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 rounded border-line text-danger focus:ring-forest"
          />
          <span>Flagged only</span>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger/10 border border-danger/25 text-sm text-danger font-medium"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Skeleton />
      ) : visibleDonations.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No donations match your filters"
          description="Try resetting status, food type, or flagged filters."
        />
      ) : (
        <div className="bg-surface rounded-3xl border border-line overflow-x-auto">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="sticky top-0 bg-paper text-ink-soft font-bold text-xs uppercase tracking-wider text-left">
              <tr>
                <th className="px-6 py-4">Donation title</th>
                <th className="px-6 py-4">Type & quantity</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Proof photos</th>
                <th className="px-6 py-4">Created / expires</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visibleDonations.map((d) => (
                <tr key={d.id} className="even:bg-paper/45 hover:bg-mint/20 transition">
                  <td className="px-6 py-4">
                    <div className="font-bold text-ink">{d.title}</div>
                    {d.description && (
                      <div className="text-xs text-ink-soft truncate max-w-xs">{d.description}</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-ink">
                      {d.quantity} {d.quantity_unit}
                    </div>
                    <span className="text-xs text-ink-soft uppercase">{d.food_type}</span>
                  </td>
                  <td className="px-6 py-4 text-xs text-ink-soft">
                    <div className="text-ink font-medium">{d.pickup_address?.street}</div>
                    <div>
                      {d.pickup_address?.city} ({d.pickup_address?.pincode})
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-start gap-1.5">
                      <StatusBadge status={d.status} />
                      {d.flagged_for_review && <StatusBadge status="FLAGGED" />}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <ProofThumbnails donation={d} size="sm" />
                  </td>
                  <td className="px-6 py-4 text-xs text-ink-soft">
                    <div>Posted: {new Date(d.created_at).toLocaleDateString()}</div>
                    <div>
                      Expires:{' '}
                      {new Date(d.expires_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (
        <Pagination
          page={page}
          limit={limit}
          total={total}
          onPageChange={setPage}
          disabled={loading}
        />
      )}
    </div>
  );
}

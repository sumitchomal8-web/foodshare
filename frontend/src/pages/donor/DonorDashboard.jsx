import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import ImageUploadField from '../../components/ImageUploadField';
import ImageWithFallback from '../../components/ImageWithFallback';
import ProofThumbnails from '../../components/ProofThumbnails';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';
import { getExpiryCountdown } from '../../utils/formatters';
import {
  PlusCircle,
  Clock,
  MapPin,
  AlertCircle,
  XCircle,
  Edit3,
  X,
  ExternalLink,
  History,
  Utensils,
} from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  FormField,
  Pill,
  SectionHeader,
  Skeleton,
  StatusBadge,
  StatusJourney,
  formInputClass,
} from '../../components/ui';

const FILTER_STATUSES = [
  '',
  'AVAILABLE',
  'ACCEPTED',
  'PICKED_UP',
  'DISTRIBUTED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
];

export default function DonorDashboard() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [expandedHistory, setExpandedHistory] = useState({});
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  // Edit Modal State
  const [editingDonation, setEditingDonation] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    quantity: '',
    quantity_unit: 'PLATES',
    description: '',
    food_image_url: '',
  });
  const [editSaving, setEditSaving] = useState(false);

  const { showToast } = useToast();

  const fetchDonations = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.donor.getMyDonations({ page: targetPage, limit: 20 });
      setDonations(res.items || []);
      setTotal(res.total ?? 0);
      setLimit(res.limit ?? 20);
      if (res.page) setPage(res.page);
    } catch (err) {
      setError(err.detail || 'Failed to load your donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations(page);
  }, [page]);

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this donation?')) return;
    setActionLoading(id);
    try {
      await api.donor.cancelDonation(id);
      showToast('Donation cancelled successfully', 'info');
      await fetchDonations(page);
    } catch (err) {
      showToast(err.detail || 'Failed to cancel donation', 'error');
      await fetchDonations(page);
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (donation) => {
    setEditingDonation(donation);
    setEditForm({
      title: donation.title,
      quantity: donation.quantity,
      quantity_unit: donation.quantity_unit,
      description: donation.description || '',
      food_image_url: donation.food_image_url || '',
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingDonation) return;

    setEditSaving(true);
    try {
      const payload = {
        title: editForm.title,
        quantity: Number(editForm.quantity),
        quantity_unit: editForm.quantity_unit,
        description: editForm.description || null,
        food_image_url: editForm.food_image_url || null,
      };

      await api.donor.updateDonation(editingDonation.id, payload);
      showToast('Donation updated successfully', 'success');
      setEditingDonation(null);
      await fetchDonations(page);
    } catch (err) {
      showToast(err.detail || 'Failed to update donation', 'error');
      await fetchDonations(page);
    } finally {
      setEditSaving(false);
    }
  };

  const visibleDonations = donations.filter(
    (d) => !statusFilter || d.status === statusFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="Donor workspace"
        title="My food donations"
        description="Manage active surplus listings, edit available items, and track rescue milestones."
        actions={
          <Button as={Link} to="/donor/create" variant="primary" size="md">
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>New donation</span>
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger/10 border border-danger/25 flex items-start gap-3 text-sm text-danger font-medium"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards & Pill Filter Tabs */}
      {!loading && total > 0 && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card variant="dark">
              <p className="text-xs font-bold uppercase tracking-wider text-mint">Total posted</p>
              <p className="text-3xl font-extrabold text-white mt-2">{total}</p>
            </Card>
            <Card variant="mint">
              <p className="text-xs font-bold uppercase tracking-wider text-forest">Available (page)</p>
              <p className="text-3xl font-extrabold text-ink mt-2">
                {donations.filter((d) => d.status === 'AVAILABLE').length}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">In transit (page)</p>
              <p className="text-3xl font-extrabold text-ink mt-2">
                {
                  donations.filter((d) =>
                    ['ACCEPTED', 'PICKED_UP', 'DISTRIBUTED'].includes(d.status)
                  ).length
                }
              </p>
            </Card>
            <Card>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Completed (page)</p>
              <p className="text-3xl font-extrabold text-ink mt-2">
                {donations.filter((d) => d.status === 'COMPLETED').length}
              </p>
            </Card>
          </div>

          <div
            role="group"
            aria-label="Filter donations by status"
            className="flex flex-wrap gap-2"
          >
            {FILTER_STATUSES.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    active
                      ? 'bg-ink text-white'
                      : 'bg-surface text-ink-soft border border-line hover:text-ink'
                  }`}
                >
                  {st === '' ? 'All' : st.replace('_', ' ')}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : total === 0 && donations.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No donations posted yet"
          description="List surplus food in under a minute so verified NGOs can claim and distribute it safely."
          action={
            <Button as={Link} to="/donor/create" variant="primary" size="md">
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Post your first donation</span>
            </Button>
          }
        />
      ) : visibleDonations.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No matching donations on this page"
          description="Try selecting All statuses or switching pages."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleDonations.map((d) => {
            const expiry = getExpiryCountdown(d.expires_at);
            const isHistoryOpen = Boolean(expandedHistory[d.id]);
            return (
              <Card key={d.id} hover className="flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <ImageWithFallback
                    src={d.food_image_url || '/images/food-fallback.jpg'}
                    alt={d.title}
                    aspectClass="aspect-[16/9]"
                  />

                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-ink leading-snug">{d.title}</h2>
                    <StatusBadge status={d.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Pill variant="dark">
                      {d.quantity} {d.quantity_unit}
                    </Pill>
                    <Pill variant="neutral">{d.food_type}</Pill>
                    <Pill variant={expiry.isUrgent ? 'warn' : 'neutral'}>
                      {expiry.label}
                    </Pill>
                  </div>

                  {d.description && (
                    <p className="text-sm text-ink-soft leading-relaxed">{d.description}</p>
                  )}

                  <ProofThumbnails donation={d} />

                  <div className="flex items-start gap-2 text-xs text-ink-soft">
                    <MapPin className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span>
                        {d.pickup_address?.street}, {d.pickup_address?.city},{' '}
                        {d.pickup_address?.pincode}
                      </span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${d.pickup_address?.street || ''}, ${d.pickup_address?.city || ''}, ${d.pickup_address?.state || ''} ${d.pickup_address?.pincode || ''}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 inline-flex items-center gap-0.5 font-bold text-forest hover:underline"
                      >
                        Map <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  {d.safety_checklist && (
                    <div className="rounded-2xl bg-mint/45 border border-forest/15 px-3 py-2 text-xs text-forest font-medium">
                      Safety checklist confirmed
                      {d.safety_checklist.allergen_notes
                        ? ` (${d.safety_checklist.allergen_notes})`
                        : ''}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-xs text-ink-soft">
                    <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                    <span>
                      Expires{' '}
                      {new Date(d.expires_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistory((prev) => ({ ...prev, [d.id]: !prev[d.id] }))
                      }
                      aria-expanded={isHistoryOpen}
                      className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-bold text-forest hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                    >
                      <History className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isHistoryOpen
                          ? 'Hide status journey'
                          : `Status journey (${d.status_history?.length || 1})`}
                      </span>
                    </button>

                    {isHistoryOpen && (
                      <div className="mt-3 pt-3 border-t border-line space-y-3">
                        <StatusJourney status={d.status} />
                        {d.status_history?.length > 0 && (
                          <div className="space-y-1.5">
                            {d.status_history.map((h, i) => (
                              <div key={i} className="flex items-center justify-between text-[11px]">
                                <StatusBadge status={h.status} />
                                <span className="text-ink-soft">
                                  {new Date(h.changed_at).toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-4 border-t border-line flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span className="text-ink-soft">
                    Posted {new Date(d.created_at).toLocaleDateString()}
                  </span>
                  {d.status === 'AVAILABLE' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `FoodShare Surplus Available: ${d.title} (${d.quantity} ${d.quantity_unit}) in ${d.pickup_address?.city || ''}. Expires at ${new Date(d.expires_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center min-h-[36px] px-2.5 rounded-full bg-paper text-forest font-bold hover:bg-mint/60 transition"
                      >
                        Share ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditModal(d)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-full border border-line text-ink font-semibold hover:bg-paper transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancel(d.id)}
                        disabled={actionLoading === d.id}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-full text-danger font-semibold hover:bg-danger/10 transition disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{actionLoading === d.id ? 'Cancelling...' : 'Cancel'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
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

      {/* Edit Donation Modal */}
      {editingDonation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-donation-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4"
        >
          <Card className="max-w-lg w-full shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-line">
              <h2 id="edit-donation-heading" className="text-lg font-bold text-ink">
                Edit donation listing
              </h2>
              <button
                type="button"
                onClick={() => setEditingDonation(null)}
                aria-label="Close edit modal"
                className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-full text-ink-soft hover:text-ink hover:bg-paper transition"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <FormField
                label="Title"
                required
                minLength={3}
                maxLength={120}
                value={editForm.title}
                onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
              />

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label="Quantity"
                  type="number"
                  min="0.1"
                  step="any"
                  required
                  value={editForm.quantity}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, quantity: e.target.value }))
                  }
                />
                <FormField label="Unit">
                  <select
                    value={editForm.quantity_unit}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, quantity_unit: e.target.value }))
                    }
                    className={formInputClass}
                  >
                    <option value="PLATES">Plates</option>
                    <option value="KG">Kg</option>
                    <option value="PACKETS">Packets</option>
                    <option value="ITEMS">Items</option>
                  </select>
                </FormField>
              </div>

              <FormField label="Description">
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className={formInputClass}
                />
              </FormField>

              <ImageUploadField
                label="Food photo (optional, max 3 MB)"
                compact
                value={editForm.food_image_url}
                onChange={(url) =>
                  setEditForm((prev) => ({ ...prev, food_image_url: url }))
                }
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-line">
                <Button variant="ghost" onClick={() => setEditingDonation(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={editSaving}>
                  {editSaving ? 'Saving...' : 'Save changes'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

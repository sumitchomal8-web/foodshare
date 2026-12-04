import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import ImageUploadField from '../../components/ImageUploadField';
import ProofThumbnails from '../../components/ProofThumbnails';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';
import { Truck, CheckCircle2, MapPin, Package, AlertCircle } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Pill,
  SectionHeader,
  Skeleton,
  StatusBadge,
  StatusJourney,
  formInputClass,
} from '../../components/ui';

const STATUS_TABS = ['', 'ACCEPTED', 'PICKED_UP', 'DISTRIBUTED', 'COMPLETED'];

export default function NgoDeliveries() {
  const { showToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [actionLoading, setActionLoading] = useState(null);
  const [proofImages, setProofImages] = useState({});
  const [pickupConditions, setPickupConditions] = useState({});
  const [pickupNotes, setPickupNotes] = useState({});
  const [error, setError] = useState('');

  const fetchMyDeliveries = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: targetPage, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      const res = await api.ngo.getMyDonations(params);
      setDonations(res.items || []);
      setTotal(res.total ?? 0);
      setLimit(res.limit ?? 20);
      if (res.page) setPage(res.page);
    } catch (err) {
      setError(err.detail || 'Failed to fetch deliveries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyDeliveries(page);
  }, [statusFilter, page]);

  const handleTransition = async (id, action) => {
    const proofUrl = proofImages[id] || '';
    const condition = pickupConditions[id] || 'OK';

    setActionLoading(id);
    try {
      if (action === 'pickup') {
        const pickupPayload = {
          pickup_condition: condition,
          pickup_notes: pickupNotes[id]?.trim() || null,
          ...(proofUrl ? { image_url: proofUrl } : {}),
        };
        await api.donations.pickup(id, pickupPayload);
        showToast('Donation marked as Picked Up!', 'success');
      } else if (action === 'distribute') {
        await api.donations.distribute(id, proofUrl || undefined);
        showToast('Donation marked as Distributed!', 'success');
      } else if (action === 'complete') {
        await api.donations.complete(id, proofUrl || undefined);
        showToast('Donation marked as Completed!', 'success');
      }

      setProofImages((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await fetchMyDeliveries(page);
    } catch (err) {
      showToast(err.detail || `Failed to transition donation: ${err.message}`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="NGO deliveries"
        title="My pickups & deliveries"
        description="Track active rescues, record pickup quality, and advance each stage through completion."
      />

      {/* Pill Status Filters */}
      <div role="group" aria-label="Filter deliveries by status" className="flex flex-wrap gap-2">
        {STATUS_TABS.map((st) => {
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

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger/10 border border-danger/25 text-sm text-danger font-medium flex items-center gap-2"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : donations.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No accepted deliveries found"
          description="Browse available food donations to claim items for pickup."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {donations.map((d) => (
            <Card key={d.id} hover className="flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-2">
                  <h2 className="text-lg font-bold text-ink leading-snug">{d.title}</h2>
                  <StatusBadge status={d.status} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Pill variant="dark">
                    {d.quantity} {d.quantity_unit}
                  </Pill>
                  <Pill variant="neutral">{d.food_type}</Pill>
                </div>

                <div className="flex items-start gap-2 text-xs text-ink-soft">
                  <MapPin className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span>
                      {d.pickup_address?.street}, {d.pickup_address?.city}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${d.pickup_address?.street || ''}, ${d.pickup_address?.city || ''}, ${d.pickup_address?.state || ''} ${d.pickup_address?.pincode || ''}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 font-bold text-forest hover:underline"
                    >
                      Directions ↗
                    </a>
                  </div>
                </div>

                {d.safety_checklist && (
                  <div className="rounded-2xl bg-mint/45 border border-forest/15 px-3 py-2 text-xs text-forest">
                    <span className="font-bold">
                      Safety checked:{' '}
                      {[
                        d.safety_checklist.within_safe_window && 'Fresh',
                        d.safety_checklist.hygienically_packed && 'Hygienic',
                        d.safety_checklist.stored_safely && 'Safe temp',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    {d.safety_checklist.allergen_notes && (
                      <p className="mt-0.5">Notes: {d.safety_checklist.allergen_notes}</p>
                    )}
                  </div>
                )}

                <ProofThumbnails donation={d} />

                <div className="pt-3 border-t border-line">
                  <StatusJourney status={d.status} />
                </div>

                <div className="text-xs text-ink-soft space-y-1">
                  {d.accepted_at && <p>Accepted: {new Date(d.accepted_at).toLocaleString()}</p>}
                  {d.picked_up_at && <p>Picked up: {new Date(d.picked_up_at).toLocaleString()}</p>}
                  {d.distributed_at && <p>Distributed: {new Date(d.distributed_at).toLocaleString()}</p>}
                  {d.completed_at && <p>Completed: {new Date(d.completed_at).toLocaleString()}</p>}
                </div>
              </div>

              {/* Next Valid Status Action Only */}
              <div className="pt-4 border-t border-line space-y-3">
                {d.status === 'ACCEPTED' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        aria-label="Pickup food condition"
                        value={pickupConditions[d.id] || 'OK'}
                        onChange={(e) =>
                          setPickupConditions((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                        className={`${formInputClass} text-xs font-semibold`}
                      >
                        <option value="OK">Condition: OK</option>
                        <option value="NOT_OK">Condition: NOT OK (Flag)</option>
                      </select>
                      <input
                        type="text"
                        aria-label="Pickup note"
                        maxLength={300}
                        placeholder="Pickup note (optional)"
                        value={pickupNotes[d.id] || ''}
                        onChange={(e) =>
                          setPickupNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                        }
                        className={`${formInputClass} text-xs`}
                      />
                    </div>
                    <ImageUploadField
                      label="Pickup proof photo (optional)"
                      compact
                      value={proofImages[d.id] || ''}
                      onChange={(url) =>
                        setProofImages((prev) => ({ ...prev, [d.id]: url }))
                      }
                    />
                    <p className="text-[11px] text-ink-soft">
                      Photo upload is optional. If upload is unavailable, you can continue without a photo.
                    </p>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => handleTransition(d.id, 'pickup')}
                      loading={actionLoading === d.id}
                      className="w-full"
                    >
                      <Truck className="w-4 h-4" aria-hidden="true" />
                      <span>{actionLoading === d.id ? 'Updating...' : 'Mark as picked up'}</span>
                    </Button>
                  </>
                )}

                {d.status === 'PICKED_UP' && (
                  <>
                    <ImageUploadField
                      label="Drop / delivery proof photo (optional)"
                      compact
                      value={proofImages[d.id] || ''}
                      onChange={(url) =>
                        setProofImages((prev) => ({ ...prev, [d.id]: url }))
                      }
                    />
                    <p className="text-[11px] text-ink-soft">
                      Photo upload is optional. If upload is unavailable, you can continue without a photo.
                    </p>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() => handleTransition(d.id, 'distribute')}
                      loading={actionLoading === d.id}
                      className="w-full"
                    >
                      <Package className="w-4 h-4" aria-hidden="true" />
                      <span>{actionLoading === d.id ? 'Updating...' : 'Mark as distributed'}</span>
                    </Button>
                  </>
                )}

                {d.status === 'DISTRIBUTED' && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => handleTransition(d.id, 'complete')}
                    loading={actionLoading === d.id}
                    className="w-full"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{actionLoading === d.id ? 'Updating...' : 'Mark as completed'}</span>
                  </Button>
                )}

                {d.status === 'COMPLETED' && (
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-forest bg-mint/60 py-2.5 px-3 rounded-2xl">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Delivery completed</span>
                  </div>
                )}
              </div>
            </Card>
          ))}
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

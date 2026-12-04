import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ImageWithFallback from '../../components/ImageWithFallback';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';
import { getExpiryCountdown } from '../../utils/formatters';
import { Search, MapPin, Clock, AlertTriangle, Utensils } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Pill,
  SectionHeader,
  Skeleton,
  StatusBadge,
  formInputClass,
} from '../../components/ui';

export default function NgoBrowse() {
  const { user, isVerifiedNgo } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cityFilter, setCityFilter] = useState(user?.address?.city || '');
  const [foodTypeFilter, setFoodTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [acceptingId, setAcceptingId] = useState(null);

  const fetchAvailable = async (overrideCity = cityFilter, targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { status: 'AVAILABLE', page: targetPage, limit: 20 };
      if (overrideCity.trim()) params.city = overrideCity.trim();
      if (foodTypeFilter) params.food_type = foodTypeFilter;

      const res = await api.donations.browse(params);
      setDonations(res.items || []);
      setTotal(res.total ?? 0);
      setLimit(res.limit ?? 20);
      if (res.page) setPage(res.page);
    } catch (err) {
      setError(err.detail || 'Failed to fetch available donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAvailable(cityFilter, page);
  }, [foodTypeFilter, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      fetchAvailable(cityFilter, 1);
    }
  };

  const handleAccept = async (donation) => {
    if (!isVerifiedNgo) {
      showToast('Your organization must be verified by an admin before accepting donations.', 'warning');
      return;
    }

    if (!window.confirm(`Accept donation "${donation.title}"? You will be assigned to pick it up.`)) {
      return;
    }

    setAcceptingId(donation.id);
    try {
      await api.donations.accept(donation.id);
      showToast(`Successfully claimed "${donation.title}"! Redirecting...`, 'success');
      navigate('/ngo/deliveries');
    } catch (err) {
      showToast(err.detail || 'Could not accept donation. It may have been claimed or expired.', 'error');
      await fetchAvailable(cityFilter, page);
    } finally {
      setAcceptingId(null);
    }
  };

  const verificationStatus = user?.ngo_profile?.verification_status;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="NGO rescue feed"
        title="Available food donations"
        description="Listings are ordered by soonest expiry so urgent surplus food is collected first."
      />

      {/* Verification Warning Banner */}
      {verificationStatus === 'REJECTED' ? (
        <Card className="bg-danger/10 border-danger/25 flex items-start gap-3 text-sm text-danger">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <span className="font-bold">Your registration was rejected: </span>
            Your NGO verification application was rejected by platform administrators. You can browse listings, but you cannot accept donations.
          </div>
        </Card>
      ) : (
        !isVerifiedNgo && (
          <Card className="bg-warn border-warn-text/20 flex items-start gap-3 text-sm text-warn-text">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-bold">Account verification pending: </span>
              Your NGO registration is currently under review by platform administrators. You can browse all available donations, but you cannot accept them until verified.
            </div>
          </Card>
        )
      )}

      {/* Top Filter Bar */}
      <Card>
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-soft" aria-hidden="true" />
            <input
              type="text"
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              placeholder="Filter by city (e.g. Bengaluru, Mumbai)..."
              className={`${formInputClass} pl-10`}
            />
          </div>

          <select
            aria-label="Filter by food type"
            value={foodTypeFilter}
            onChange={(e) => {
              setFoodTypeFilter(e.target.value);
              setPage(1);
            }}
            className={`${formInputClass} sm:w-48`}
          >
            <option value="">All food types</option>
            <option value="COOKED">Cooked</option>
            <option value="PACKAGED">Packaged</option>
            <option value="RAW">Raw</option>
            <option value="BAKERY">Bakery</option>
            <option value="OTHER">Other</option>
          </select>

          <Button type="submit" variant="primary" size="md">
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Filter</span>
          </Button>

          {user?.address?.city && (
            <Button
              variant="ghost"
              size="md"
              onClick={() => {
                const next = cityFilter === user.address.city ? '' : user.address.city;
                setCityFilter(next);
                if (page !== 1) {
                  setPage(1);
                } else {
                  fetchAvailable(next, 1);
                }
              }}
            >
              {cityFilter === user.address.city ? 'All cities' : `My city (${user.address.city})`}
            </Button>
          )}
        </form>
      </Card>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-danger/10 border border-danger/25 text-sm text-danger font-medium"
        >
          {error}
        </div>
      )}

      {/* Grid of Donations */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : donations.length === 0 ? (
        <EmptyState
          icon={Utensils}
          title="No available donations found"
          description="Try clearing your city or food type filter to view listings across other areas."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {donations.map((d) => {
            const expiry = getExpiryCountdown(d.expires_at);
            return (
              <Card key={d.id} hover className="flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <ImageWithFallback
                    src={d.food_image_url || '/images/food-fallback.jpg'}
                    alt={d.title}
                    aspectClass="aspect-[16/9]"
                  />

                  <div className="flex justify-between items-start gap-2">
                    <h2 className="text-lg font-bold text-ink leading-snug">{d.title}</h2>
                    <StatusBadge status={d.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Pill variant="mint">
                      {d.quantity} {d.quantity_unit}
                    </Pill>
                    <Pill variant="neutral">{d.food_type}</Pill>
                    {expiry.isUrgent && <Pill variant="warn">Urgent</Pill>}
                  </div>

                  {d.description && (
                    <p className="text-sm text-ink-soft leading-relaxed">{d.description}</p>
                  )}

                  {d.safety_checklist && (
                    <div className="rounded-2xl bg-mint/45 border border-forest/15 px-3 py-2 text-xs text-forest space-y-0.5">
                      <p className="font-bold">
                        Safety checked:{' '}
                        {[
                          d.safety_checklist.within_safe_window && 'Fresh',
                          d.safety_checklist.hygienically_packed && 'Hygienic pack',
                          d.safety_checklist.stored_safely && 'Safe temp',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {d.safety_checklist.allergen_notes && (
                        <p>Notes: {d.safety_checklist.allergen_notes}</p>
                      )}
                    </div>
                  )}

                  <div className="flex items-start gap-2 text-xs text-ink-soft">
                    <MapPin className="w-4 h-4 text-forest flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      {d.pickup_address?.street === 'Hidden until accepted' ? (
                        <span>
                          {d.pickup_address?.city} ({d.pickup_address?.pincode}) ·{' '}
                          <span className="italic">Street revealed after acceptance</span>
                        </span>
                      ) : (
                        <>
                          <span>
                            {d.pickup_address?.street}, {d.pickup_address?.city} ({d.pickup_address?.pincode})
                          </span>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${d.pickup_address?.street || ''}, ${d.pickup_address?.city || ''}, ${d.pickup_address?.state || ''} ${d.pickup_address?.pincode || ''}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 font-bold text-forest hover:underline"
                          >
                            Map ↗
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs pt-1">
                    <div className="flex items-center gap-1.5 text-ink-soft">
                      <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span>
                        {new Date(d.expires_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <Pill variant={expiry.isUrgent ? 'warn' : 'neutral'}>{expiry.label}</Pill>
                  </div>
                </div>

                <div className="pt-4 border-t border-line">
                  <Button
                    variant={isVerifiedNgo ? 'primary' : 'ghost'}
                    size="md"
                    onClick={() => handleAccept(d)}
                    loading={acceptingId === d.id}
                    disabled={!isVerifiedNgo || acceptingId === d.id}
                    className="w-full"
                  >
                    {acceptingId === d.id
                      ? 'Claiming...'
                      : !isVerifiedNgo
                      ? 'Verification required'
                      : 'Accept donation'}
                  </Button>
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
    </div>
  );
}

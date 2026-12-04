import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';
import { Building2, Save, AlertCircle } from 'lucide-react';
import { Button, Card, FormField, Pill, SectionHeader, StatusBadge } from '../components/ui';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    fssai_registration_number: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      phone: user.phone || '',
      street: user.address?.street || '',
      city: user.address?.city || '',
      state: user.address?.state || '',
      pincode: user.address?.pincode || '',
      fssai_registration_number: user.ngo_profile?.fssai_registration_number || '',
    });
  }, [user]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const fssaiTrimmed = form.fssai_registration_number.trim();
    if (user?.role === 'NGO' && fssaiTrimmed && !/^\d{14}$/.test(fssaiTrimmed)) {
      setError('FSSAI Registration Number must be exactly 14 digits (or leave blank).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
        },
        ...(user?.role === 'NGO' ? { fssai_registration_number: fssaiTrimmed || null } : {}),
      };
      await api.users.updateMe(payload);
      await refreshUser();
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      setError(err.detail || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  const ngo = user.ngo_profile;
  const verificationStatus = ngo?.verification_status;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="Account"
        title="Profile & verification"
        description="Review your account status and update your contact or base pickup details."
        actions={<Pill variant="dark">{user.role}</Pill>}
      />

      {/* NGO / Volunteer Profile & Verification Summary */}
      {user.role === 'NGO' && ngo && (
        <Card variant={verificationStatus === 'VERIFIED' ? 'mint' : 'plain'} className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-surface text-forest flex items-center justify-center flex-shrink-0 border border-line">
                <Building2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-ink">{ngo.organization_name}</h2>
                <p className="text-xs text-ink-soft mt-0.5">
                  Type: <span className="font-semibold text-ink">{ngo.org_type}</span>
                  {ngo.registration_number && (
                    <> · Reg No: <span className="font-mono text-ink">{ngo.registration_number}</span></>
                  )}
                </p>
              </div>
            </div>

            <StatusBadge status={verificationStatus || 'PENDING'} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-line/80 text-xs">
            <div>
              <span className="text-ink-soft block">FSSAI Reg. Number</span>
              <span className="font-mono font-bold text-ink mt-0.5 block">
                {ngo.fssai_registration_number || 'Not provided'}
              </span>
            </div>
            <div>
              <span className="text-ink-soft block">Account Status</span>
              <span className="font-bold text-ink mt-0.5 block">
                {user.is_active ? 'Active' : 'Disabled'}
              </span>
            </div>
            <div>
              <span className="text-ink-soft block">Verified At</span>
              <span className="font-bold text-ink mt-0.5 block">
                {ngo.verified_at ? formatDate(ngo.verified_at) : 'Pending'}
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* Editable Contact & Address Card */}
      <form onSubmit={handleSubmit}>
        <Card className="space-y-6">
          <h2 className="text-lg font-bold text-ink">Contact & base address</h2>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-danger/10 border border-danger/25 flex items-start gap-3 text-sm text-danger font-medium"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Full name"
              name="name"
              required
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
            />
            <FormField
              label="Email address (read-only)"
              type="email"
              value={user.email}
              disabled
            />
            <FormField
              label="Phone number"
              type="tel"
              name="phone"
              required
              autoComplete="tel"
              value={form.phone}
              onChange={handleChange}
            />
            {user.role === 'NGO' && (
              <FormField
                label="FSSAI registration number (14 digits, optional)"
                name="fssai_registration_number"
                maxLength={14}
                autoComplete="off"
                value={form.fssai_registration_number}
                onChange={handleChange}
                placeholder="e.g. 12345678901234"
              />
            )}
          </div>

          <div className="pt-4 border-t border-line space-y-4">
            <h3 className="text-sm font-bold text-ink">Base address</h3>
            <FormField
              label="Street address"
              name="street"
              required
              autoComplete="street-address"
              value={form.street}
              onChange={handleChange}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                label="City"
                name="city"
                required
                autoComplete="address-level2"
                value={form.city}
                onChange={handleChange}
              />
              <FormField
                label="State"
                name="state"
                required
                autoComplete="address-level1"
                value={form.state}
                onChange={handleChange}
              />
              <FormField
                label="Pincode"
                name="pincode"
                required
                minLength={4}
                autoComplete="postal-code"
                value={form.pincode}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-line">
            <span className="text-xs text-ink-soft">
              Member since: {user.created_at ? formatDate(user.created_at) : '—'}
            </span>
            <Button type="submit" variant="primary" size="md" loading={saving}>
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}

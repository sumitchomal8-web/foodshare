import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, Check, Truck, Utensils } from 'lucide-react';
import { Button, Card, FormField, Pill, SectionHeader, formInputClass } from '../components/ui';

export default function Register() {
  const [role, setRole] = useState('DONOR'); // 'DONOR' | 'NGO'
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    pincode: '',
    organization_name: '',
    org_type: 'NGO',
    registration_number: '',
    fssai_registration_number: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      phone: formData.phone,
      role: role,
      address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
      },
    };

    if (role === 'NGO') {
      payload.ngo_profile = {
        organization_name: formData.organization_name,
        org_type: formData.org_type,
        registration_number: formData.registration_number || null,
        fssai_registration_number: formData.fssai_registration_number.trim() || null,
      };
    }

    try {
      const user = await register(payload);
      if (user.role === 'DONOR') navigate('/donor');
      else if (user.role === 'NGO') navigate('/ngo');
      else navigate('/');
    } catch (err) {
      setError(err.detail || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Registration Form */}
        <Card className="lg:col-span-8 md:p-8 space-y-6">
          <SectionHeader
            as="h1"
            pill="Get started"
            title="Create your account"
            description="Choose your role below and enter your contact details."
          />

          {/* Role Toggle: Two Large Selectable Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Account role">
            <button
              type="button"
              aria-pressed={role === 'DONOR'}
              onClick={() => setRole('DONOR')}
              className={`min-h-[72px] p-4 rounded-2xl border text-left transition flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                role === 'DONOR'
                  ? 'bg-mint border-forest/40 text-ink shadow-sm'
                  : 'bg-paper border-line text-ink-soft hover:text-ink'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-surface text-forest flex items-center justify-center flex-shrink-0">
                <Utensils className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">Food Donor</p>
                <p className="text-xs text-ink-soft mt-0.5">Post surplus meals from kitchens or events</p>
              </div>
            </button>

            <button
              type="button"
              aria-pressed={role === 'NGO'}
              onClick={() => setRole('NGO')}
              className={`min-h-[72px] p-4 rounded-2xl border text-left transition flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                role === 'NGO'
                  ? 'bg-mint border-forest/40 text-ink shadow-sm'
                  : 'bg-paper border-line text-ink-soft hover:text-ink'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-surface text-forest flex items-center justify-center flex-shrink-0">
                <Truck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-ink">NGO / Volunteer</p>
                <p className="text-xs text-ink-soft mt-0.5">Collect and distribute verified rescues</p>
              </div>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-danger/10 border border-danger/25 flex items-start gap-3 text-sm text-danger font-medium"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Full name"
                name="name"
                required
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Your full name"
              />
              <FormField
                label="Email address"
                type="email"
                name="email"
                required
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
              />
              <FormField
                label="Password"
                type="password"
                name="password"
                required
                minLength={8}
                autoComplete="new-password"
                hint="Minimum 8 characters"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
              />
              <FormField
                label="Phone number"
                type="tel"
                name="phone"
                required
                autoComplete="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
            </div>

            <div className="pt-4 border-t border-line space-y-4">
              <h2 className="text-sm font-bold text-ink">Address details</h2>
              <FormField
                label="Street / locality"
                name="street"
                required
                autoComplete="street-address"
                value={formData.street}
                onChange={handleChange}
                placeholder="Building, street, or landmark"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  label="City"
                  name="city"
                  required
                  autoComplete="address-level2"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Bengaluru"
                />
                <FormField
                  label="State"
                  name="state"
                  required
                  autoComplete="address-level1"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="Karnataka"
                />
                <FormField
                  label="Pincode"
                  name="pincode"
                  required
                  minLength={4}
                  autoComplete="postal-code"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="560001"
                />
              </div>
            </div>

            {role === 'NGO' && (
              <div className="rounded-3xl bg-mint/50 border border-forest/20 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-ink">NGO / Volunteer details</h2>
                  <Pill variant="neutral">Admin verified</Pill>
                </div>

                <FormField
                  label="Organization / group name"
                  name="organization_name"
                  required
                  autoComplete="organization"
                  value={formData.organization_name}
                  onChange={handleChange}
                  placeholder="e.g. Feed India Foundation"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Organization type" required>
                    <select
                      name="org_type"
                      value={formData.org_type}
                      onChange={handleChange}
                      className={formInputClass}
                    >
                      <option value="NGO">Registered NGO</option>
                      <option value="VOLUNTEER">Volunteer Group</option>
                    </select>
                  </FormField>

                  <FormField
                    label={`Registration number ${formData.org_type === 'NGO' ? '' : '(optional)'}`}
                    name="registration_number"
                    required={formData.org_type === 'NGO'}
                    autoComplete="off"
                    value={formData.registration_number}
                    onChange={handleChange}
                    placeholder="e.g. KA-NGO-2024"
                  />
                </div>

                <FormField
                  label="FSSAI registration number (optional)"
                  name="fssai_registration_number"
                  pattern="\d{14}"
                  maxLength={14}
                  autoComplete="off"
                  hint="14-digit FSSAI number shown to admins during verification"
                  value={formData.fssai_registration_number}
                  onChange={handleChange}
                  placeholder="e.g. 12345678901234"
                />
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              {loading ? 'Creating account...' : 'Complete registration'}
            </Button>
          </form>

          <p className="text-sm text-ink-soft pt-2">
            Already registered?{' '}
            <Link
              to="/login"
              className="text-forest font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest rounded"
            >
              Sign in here
            </Link>
          </p>
        </Card>

        {/* Right: Mint Reassurance Card */}
        <Card variant="mint" className="lg:col-span-4 md:p-8 space-y-5">
          <Pill variant="neutral">Before you start</Pill>
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            {role === 'NGO'
              ? 'Verification protects communities'
              : 'Your contact details stay secure'}
          </h2>
          <p className="text-sm text-ink/80 leading-relaxed">
            {role === 'NGO'
              ? 'New NGO and volunteer accounts can browse available donations right away. Admin approval unlocks accepting and managing pickups.'
              : 'Your default pickup address pre-fills new listings, and street details remain hidden until a verified NGO claims your donation.'}
          </p>
          <ul className="space-y-2.5 text-sm text-ink/85 pt-4 border-t border-forest/15">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
              <span>Edit contact or address details anytime on your Profile.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
              <span>Instant access to your role dashboard after signing up.</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

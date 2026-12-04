import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ImageUploadField from '../../components/ImageUploadField';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button, Card, FormField, Pill, SectionHeader, formInputClass } from '../../components/ui';

export default function CreateDonation() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Set default available_from (now) and expires_at (4 hours from now)
  const now = new Date();
  const defaultAvailable = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  const defaultExpires = new Date(now.getTime() + 4 * 3600 * 1000 - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

  const [formData, setFormData] = useState({
    title: '',
    food_type: 'COOKED',
    quantity: '',
    quantity_unit: 'PLATES',
    description: '',
    food_image_url: '',
    prepared_at: defaultAvailable,
    storage_type: 'HOT',
    hygienically_packed: false,
    stored_safely: false,
    within_safe_window: false,
    allergen_notes: '',
    available_from: defaultAvailable,
    expires_at: defaultExpires,
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    pincode: user?.address?.pincode || '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [repeating, setRepeating] = useState(false);

  const handleRepeatLast = async () => {
    setError('');
    setRepeating(true);
    try {
      const res = await api.donor.getMyDonations({ page: 1, limit: 1 });
      const last = res.items?.[0];
      if (!last) {
        setError('No previous donation found to repeat.');
        return;
      }
      setFormData((prev) => ({
        ...prev,
        title: last.title || '',
        food_type: last.food_type || 'COOKED',
        quantity: last.quantity || '',
        quantity_unit: last.quantity_unit || 'PLATES',
        description: last.description || '',
        storage_type: last.safety_checklist?.storage_type || prev.storage_type,
        allergen_notes: last.safety_checklist?.allergen_notes || '',
        street: last.pickup_address?.street || prev.street,
        city: last.pickup_address?.city || prev.city,
        state: last.pickup_address?.state || prev.state,
        pincode: last.pickup_address?.pincode || prev.pincode,
      }));
    } catch (err) {
      setError(err.detail || 'Could not load your previous donation.');
    } finally {
      setRepeating(false);
    }
  };

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.hygienically_packed || !formData.stored_safely || !formData.within_safe_window) {
      setError('Please confirm all 3 food safety checklist items before publishing.');
      return;
    }

    setLoading(true);

    const payload = {
      title: formData.title,
      food_type: formData.food_type,
      quantity: Number(formData.quantity),
      quantity_unit: formData.quantity_unit,
      description: formData.description || null,
      food_image_url: formData.food_image_url || null,
      safety_checklist: {
        hygienically_packed: formData.hygienically_packed,
        stored_safely: formData.stored_safely,
        within_safe_window: formData.within_safe_window,
        safe_to_eat_declared: true,
        prepared_at: formData.prepared_at ? new Date(formData.prepared_at).toISOString() : null,
        storage_type: formData.storage_type,
        allergen_notes: formData.allergen_notes.trim() || null,
      },
      available_from: new Date(formData.available_from).toISOString(),
      expires_at: new Date(formData.expires_at).toISOString(),
      pickup_address: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
      },
    };

    try {
      await api.donor.createDonation(payload);
      navigate('/donor');
    } catch (err) {
      setError(err.detail || 'Failed to create donation. Check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="New listing"
        title="Post surplus food"
        description="Complete the steps below so a verified NGO can inspect and claim your donation."
        actions={
          <Button
            variant="ghost"
            size="md"
            onClick={handleRepeatLast}
            loading={repeating}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{repeating ? 'Loading...' : 'Repeat last donation'}</span>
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

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Food details */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Pill variant="neutral">Step 01 · Food details</Pill>
          </div>

          <FormField
            label="Donation title"
            name="title"
            required
            minLength={3}
            maxLength={120}
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Veg Pulao & Curry (40 plates)"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Food type" required>
              <select
                name="food_type"
                value={formData.food_type}
                onChange={handleChange}
                className={formInputClass}
              >
                <option value="COOKED">Cooked</option>
                <option value="PACKAGED">Packaged</option>
                <option value="RAW">Raw</option>
                <option value="BAKERY">Bakery</option>
                <option value="OTHER">Other</option>
              </select>
            </FormField>

            <FormField
              label="Quantity"
              type="number"
              min="0.1"
              step="any"
              required
              name="quantity"
              value={formData.quantity}
              onChange={handleChange}
              placeholder="e.g. 25"
            />

            <FormField label="Unit" required>
              <select
                name="quantity_unit"
                value={formData.quantity_unit}
                onChange={handleChange}
                className={formInputClass}
              >
                <option value="PLATES">Plates</option>
                <option value="KG">Kg</option>
                <option value="PACKETS">Packets</option>
                <option value="ITEMS">Items</option>
              </select>
            </FormField>
          </div>

          <FormField label="Description / notes (optional)">
            <textarea
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              placeholder="Freshly prepared for a banquet. Stored in insulated containers."
              className={formInputClass}
            />
          </FormField>
        </Card>

        {/* Step 2: Pickup and timing */}
        <Card className="space-y-4">
          <Pill variant="neutral">Step 02 · Pickup & timing</Pill>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Available from"
              type="datetime-local"
              required
              name="available_from"
              value={formData.available_from}
              onChange={handleChange}
            />
            <FormField
              label="Expires at"
              type="datetime-local"
              required
              name="expires_at"
              value={formData.expires_at}
              onChange={handleChange}
            />
          </div>

          <FormField
            label="Pickup street / landmark"
            name="street"
            required
            hint="Hidden from browsing NGOs until your donation is accepted."
            value={formData.street}
            onChange={handleChange}
            placeholder="Street address / Gate / Landmark"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField
              label="City"
              name="city"
              required
              value={formData.city}
              onChange={handleChange}
              placeholder="City"
            />
            <FormField
              label="State"
              name="state"
              required
              value={formData.state}
              onChange={handleChange}
              placeholder="State"
            />
            <FormField
              label="Pincode"
              name="pincode"
              required
              value={formData.pincode}
              onChange={handleChange}
              placeholder="Pincode"
            />
          </div>
        </Card>

        {/* Step 3: Safety checklist */}
        <Card variant="mint" className="space-y-4">
          <Pill variant="dark">Step 03 · Freshness & food safety</Pill>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Prepared / packed at"
              type="datetime-local"
              name="prepared_at"
              value={formData.prepared_at}
              onChange={handleChange}
            />
            <FormField label="Storage condition">
              <select
                name="storage_type"
                value={formData.storage_type}
                onChange={handleChange}
                className={formInputClass}
              >
                <option value="HOT">Hot / Insulated</option>
                <option value="COLD">Refrigerated / Cold</option>
                <option value="AMBIENT">Room Temperature / Dry</option>
              </select>
            </FormField>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-2xl bg-surface/80 border border-forest/15 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                name="within_safe_window"
                checked={formData.within_safe_window}
                onChange={handleChange}
                className="w-4 h-4 rounded border-line text-forest focus:ring-forest"
              />
              <span>Food is freshly prepared / within safe consumption window</span>
            </label>

            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-2xl bg-surface/80 border border-forest/15 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                name="hygienically_packed"
                checked={formData.hygienically_packed}
                onChange={handleChange}
                className="w-4 h-4 rounded border-line text-forest focus:ring-forest"
              />
              <span>Food is hygienically packed in clean, sealed containers</span>
            </label>

            <label className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-2xl bg-surface/80 border border-forest/15 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                name="stored_safely"
                checked={formData.stored_safely}
                onChange={handleChange}
                className="w-4 h-4 rounded border-line text-forest focus:ring-forest"
              />
              <span>Stored at safe temperature until pickup</span>
            </label>
          </div>

          <FormField
            label="Allergen / dietary notes (optional)"
            name="allergen_notes"
            maxLength={300}
            value={formData.allergen_notes}
            onChange={handleChange}
            placeholder="e.g. Contains nuts, dairy, or 100% vegetarian"
          />
        </Card>

        {/* Step 4: Photo & publish */}
        <Card className="space-y-5">
          <Pill variant="neutral">Step 04 · Photo & publish</Pill>

          <ImageUploadField
            label="Food photo (optional, max 3 MB)"
            value={formData.food_image_url}
            onChange={(url) => setFormData((prev) => ({ ...prev, food_image_url: url }))}
          />

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-line">
            <Button
              variant="ghost"
              size="lg"
              onClick={() => navigate('/donor')}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg" loading={loading}>
              {loading ? 'Publishing...' : 'Publish donation'}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}

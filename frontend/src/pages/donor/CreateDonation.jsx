import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import ImageUploadField from '../../components/ImageUploadField';
import { Utensils, AlertCircle, RotateCcw } from 'lucide-react';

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
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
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
    <div className="max-w-2xl mx-auto py-8 px-4">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-600">
              <Utensils className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">List Surplus Food Donation</h1>
              <p className="text-xs text-slate-500">Provide accurate details for collecting NGOs</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRepeatLast}
            disabled={repeating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{repeating ? 'Loading...' : 'Repeat Last Donation'}</span>
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Donation Title *
            </label>
            <input
              type="text"
              required
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Veg Pulao & Curry (40 plates)"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Food Type *
              </label>
              <select
                name="food_type"
                value={formData.food_type}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
              >
                <option value="COOKED">Cooked</option>
                <option value="PACKAGED">Packaged</option>
                <option value="RAW">Raw</option>
                <option value="BAKERY">Bakery</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Quantity *
              </label>
              <input
                type="number"
                min="0.1"
                step="any"
                required
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="e.g. 25"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Unit *
              </label>
              <select
                name="quantity_unit"
                value={formData.quantity_unit}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
              >
                <option value="PLATES">Plates</option>
                <option value="KG">Kg</option>
                <option value="PACKETS">Packets</option>
                <option value="ITEMS">Items</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Description / Notes (Optional)
            </label>
            <textarea
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              placeholder="Freshly prepared for a banquet. Stored in hot cases."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          <ImageUploadField
            label="Food Photo (Optional, max 3 MB)"
            value={formData.food_image_url}
            onChange={(url) => setFormData((prev) => ({ ...prev, food_image_url: url }))}
          />

          {/* Food Safety Checklist */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase text-emerald-900 tracking-wider">
              Freshness & Food Safety Declaration *
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">
                  Prepared / Packed At
                </label>
                <input
                  type="datetime-local"
                  name="prepared_at"
                  value={formData.prepared_at}
                  onChange={handleChange}
                  className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-500 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase mb-1">
                  Storage Condition
                </label>
                <select
                  name="storage_type"
                  value={formData.storage_type}
                  onChange={handleChange}
                  className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-500 text-xs"
                >
                  <option value="HOT">Hot / Insulated</option>
                  <option value="COLD">Refrigerated / Cold</option>
                  <option value="AMBIENT">Room Temperature / Dry</option>
                </select>
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                name="within_safe_window"
                checked={formData.within_safe_window}
                onChange={handleChange}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Food is freshly prepared / within safe consumption window</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                name="hygienically_packed"
                checked={formData.hygienically_packed}
                onChange={handleChange}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Food is hygienically packed in clean, sealed containers</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                name="stored_safely"
                checked={formData.stored_safely}
                onChange={handleChange}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Stored at safe temperature until pickup</span>
            </label>
            <input
              type="text"
              name="allergen_notes"
              maxLength={300}
              value={formData.allergen_notes}
              onChange={handleChange}
              placeholder="Allergen / dietary notes (e.g. Contains nuts, dairy, or 100% veg)"
              className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-lg focus:ring-2 focus:ring-emerald-500 text-xs"
            />
          </div>

          {/* Timing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Available From *
              </label>
              <input
                type="datetime-local"
                required
                name="available_from"
                value={formData.available_from}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Expires At *
              </label>
              <input
                type="datetime-local"
                required
                name="expires_at"
                value={formData.expires_at}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
              />
            </div>
          </div>

          {/* Pickup Address */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">
              Pickup Location
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                required
                name="street"
                value={formData.street}
                onChange={handleChange}
                placeholder="Street Address / Gate / Landmark"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="City"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
                />
                <input
                  type="text"
                  required
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="State"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
                />
                <input
                  type="text"
                  required
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="Pincode"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate('/donor')}
              className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-700 font-semibold hover:bg-slate-50 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-sm transition disabled:opacity-50 text-sm"
            >
              {loading ? 'Publishing...' : 'Publish Donation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

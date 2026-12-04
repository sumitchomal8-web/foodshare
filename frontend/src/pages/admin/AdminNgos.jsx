import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import Pagination from '../../components/Pagination';
import { useToast } from '../../context/ToastContext';
import { Check, X, Shield, AlertCircle, Building2, MapPin, Phone, Mail } from 'lucide-react';
import { Button, Card, EmptyState, Pill, SectionHeader, Skeleton, StatusBadge } from '../../components/ui';

export default function AdminNgos() {
  const { showToast } = useToast();
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const fetchPendingNgos = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.admin.getPendingNgos({ page: targetPage, limit: 20 });
      setNgos(res.items || []);
      setTotal(res.total ?? 0);
      setLimit(res.limit ?? 20);
      if (res.page) setPage(res.page);
    } catch (err) {
      setError(err.detail || 'Failed to fetch pending NGOs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingNgos(page);
  }, [page]);

  const handleVerify = async (id, approve) => {
    const actionLabel = approve ? 'Approve' : 'Reject';
    if (!window.confirm(`${actionLabel} verification for this organization?`)) return;

    setActionLoading(id);
    try {
      await api.admin.verifyNgo(id, approve);
      showToast(`NGO application ${approve ? 'approved' : 'rejected'} successfully`, approve ? 'success' : 'info');
      await fetchPendingNgos(page);
    } catch (err) {
      showToast(err.detail || `Failed to ${actionLabel.toLowerCase()} NGO`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SectionHeader
        as="h1"
        pill="Verification"
        title="Pending NGO applications"
        description="Inspect registration details and FSSAI credentials before enabling donation claims."
      />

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
        <div className="space-y-4">
          <Skeleton />
          <Skeleton />
        </div>
      ) : ngos.length === 0 ? (
        <EmptyState
          icon={Shield}
          title="All caught up"
          description="There are no pending NGO verification applications right now."
        />
      ) : (
        <div className="space-y-4">
          {ngos.map((ngo) => (
            <Card
              key={ngo.id}
              className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-bold text-ink">
                    {ngo.ngo_profile?.organization_name || ngo.name}
                  </h2>
                  <Pill variant="neutral">{ngo.ngo_profile?.org_type || 'NGO'}</Pill>
                  <StatusBadge status={ngo.ngo_profile?.verification_status || 'PENDING'} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2 text-xs text-ink-soft">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-forest flex-shrink-0" aria-hidden="true" />
                    <span>
                      Reg: {ngo.ngo_profile?.registration_number || 'N/A'}
                      {ngo.ngo_profile?.fssai_registration_number
                        ? ` · FSSAI: ${ngo.ngo_profile.fssai_registration_number}`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-forest flex-shrink-0" aria-hidden="true" />
                    <span>{ngo.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-forest flex-shrink-0" aria-hidden="true" />
                    <span>{ngo.phone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-forest flex-shrink-0" aria-hidden="true" />
                    <span>
                      {ngo.address?.city}, {ngo.address?.state}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full md:w-auto flex-shrink-0">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleVerify(ngo.id, true)}
                  loading={actionLoading === ngo.id}
                  className="flex-1 md:flex-none"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Approve</span>
                </Button>
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => handleVerify(ngo.id, false)}
                  disabled={actionLoading === ngo.id}
                  className="flex-1 md:flex-none"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Reject</span>
                </Button>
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

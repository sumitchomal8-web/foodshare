import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, ShieldCheck, Check } from 'lucide-react';
import { Button, Card, FormField, Pill, SectionHeader } from '../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user.role === 'DONOR') navigate('/donor');
      else if (user.role === 'NGO') navigate('/ngo');
      else if (user.role === 'ADMIN') navigate('/admin');
      else navigate('/');
    } catch (err) {
      setError(err.detail || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Login Form */}
        <Card className="lg:col-span-7 md:p-8 space-y-6">
          <SectionHeader
            as="h1"
            pill="Sign in"
            title="Welcome back"
            description="Sign in with your FoodShare email and password to manage donations or pickups."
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              label="Email address"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />

            <FormField
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />

            <div className="pt-2">
              <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                {loading ? 'Signing in...' : 'Sign in'}
              </Button>
            </div>
          </form>

          <p className="text-sm text-ink-soft pt-2">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="text-forest font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest rounded"
            >
              Register here
            </Link>
          </p>
        </Card>

        {/* Right: Mint Reassurance Panel */}
        <Card variant="mint" className="lg:col-span-5 md:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-surface text-forest flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <Pill variant="neutral">Role-based access</Pill>
            <h2 className="text-2xl font-bold text-ink tracking-tight">
              Trusted surplus food coordination
            </h2>
            <p className="text-sm text-ink/80 leading-relaxed">
              Every account routes straight to its workspace—whether you are posting surplus meals, claiming local pickups, or verifying partner NGOs.
            </p>
          </div>

          <ul className="space-y-2.5 text-sm text-ink/85 pt-4 border-t border-forest/15">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
              <span>Donor addresses stay private until an NGO claims.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-forest mt-0.5 flex-shrink-0" aria-hidden="true" />
              <span>Only admin-verified NGOs can accept donations.</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { Button, Card } from '../../components/ui';
import { Navbar } from '../../components/Navbar';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto max-w-md px-4 py-14">
        <Card padding="p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6D6FF]/70 text-[#7027C8]">
              <KeyRound className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#25213A]">Forgot Password</h1>
            <p className="mt-1 text-sm text-[#77738A]">
              Enter your registered email to request a password reset token.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
              {error}
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-xs text-[#16A34A]">
                {result.message}
              </div>
              {result.dev_reset_token && (
                <div className="rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3 text-xs">
                  <p className="font-semibold text-[#452078]">Development Reset Token:</p>
                  <code className="mt-1 block break-all rounded bg-white p-2 text-[11px] text-[#25213A]">
                    {result.dev_reset_token}
                  </code>
                </div>
              )}
              <Link
                to={
                  result.dev_reset_token
                    ? `/reset-password?token=${encodeURIComponent(result.dev_reset_token)}`
                    : '/reset-password'
                }
              >
                <Button className="w-full">Proceed to Reset Password</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@university.edu"
                />
              </div>
              <Button type="submit" loading={loading} className="w-full">
                Generate Reset Token
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs">
            <Link to="/login" className="font-medium text-[#7027C8] hover:underline">
              Back to Login
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

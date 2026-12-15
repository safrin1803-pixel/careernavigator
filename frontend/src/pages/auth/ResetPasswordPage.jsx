import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button, Card } from '../../components/ui';
import { Navbar } from '../../components/Navbar';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      toast.success('Password updated! Please sign in with your new password.');
      navigate('/login');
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
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#25213A]">Reset Password</h1>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input-field"
                placeholder="Paste reset token"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
                placeholder="Min 8 chars, A-Z, a-z, 0-9"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                Confirm Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
                placeholder="Confirm new password"
              />
            </div>
            <Button type="submit" loading={loading} className="w-full">
              Reset Password
            </Button>
          </form>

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

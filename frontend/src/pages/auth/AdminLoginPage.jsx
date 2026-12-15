import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { Button, Card } from '../../components/ui';
import { Navbar } from '../../components/Navbar';

const schema = z.object({
  email: z.string().email('Enter a valid administrator email'),
  password: z.string().min(1, 'Password is required'),
});

export function AdminLoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login(values.email, values.password, 'admin');
      toast.success('Signed in to Admin Portal');
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Administrator authentication failed.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
        <Card padding="p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#452078] text-white">
              <Shield className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#25213A]">Administrator Portal</h1>
            <p className="mt-1 text-sm text-[#77738A]">
              Restricted access for platform management and analytics.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#25213A]">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
                <input
                  type="email"
                  {...register('email')}
                  className="input-field pl-9"
                  placeholder="admin@careernavigator.edu"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#25213A]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
                <input
                  type="password"
                  {...register('password')}
                  className="input-field pl-9"
                  placeholder="Enter admin password"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign In as Administrator
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3 text-xs text-[#77738A]">
            <p className="font-semibold text-[#452078]">Demo Admin Credentials</p>
            <p className="mt-0.5">admin@careernavigator.edu / Admin@12345</p>
            <button
              type="button"
              onClick={() => {
                setValue('email', 'admin@careernavigator.edu');
                setValue('password', 'Admin@12345');
              }}
              className="mt-1.5 font-semibold text-[#7027C8] hover:underline"
            >
              Fill Admin Credentials
            </button>
          </div>

          <div className="mt-5 text-center text-xs">
            <Link to="/login" className="font-medium text-[#7027C8] hover:underline">
              Back to Student Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

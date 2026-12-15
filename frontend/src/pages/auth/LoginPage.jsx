import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Compass, Lock, Mail, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { Button, Card } from '../../components/ui';
import { Navbar } from '../../components/Navbar';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password, 'student');
      toast.success(`Welcome back, ${user.full_name}`);
      const dest = location.state?.from?.pathname || '/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to sign in.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
        <Card padding="p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7027C8] text-white">
              <Compass className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#25213A]">Student Sign In</h1>
            <p className="mt-1 text-sm text-[#77738A]">
              Access your assessments, roadmaps, and resume workspace.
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
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
                <input
                  type="email"
                  {...register('email')}
                  className="input-field pl-9"
                  placeholder="student@careernavigator.edu"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#25213A]">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#7027C8] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#77738A]" />
                <input
                  type="password"
                  {...register('password')}
                  className="input-field pl-9"
                  placeholder="Enter your password"
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" loading={isSubmitting} className="w-full">
              Sign In
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-[#E6D6FF] bg-[#F8F7FC] p-3 text-xs text-[#77738A]">
            <p className="font-semibold text-[#452078]">Demo Student Account</p>
            <p className="mt-0.5">student@careernavigator.edu / Student@12345</p>
            <button
              type="button"
              onClick={() => {
                setValue('email', 'student@careernavigator.edu');
                setValue('password', 'Student@12345');
              }}
              className="mt-1.5 font-semibold text-[#7027C8] hover:underline"
            >
              Fill Demo Credentials
            </button>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-[#F8F7FC] pt-4 text-xs">
            <Link to="/register" className="font-medium text-[#7027C8] hover:underline">
              Create student account
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 font-medium text-[#77738A] hover:text-[#25213A]"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

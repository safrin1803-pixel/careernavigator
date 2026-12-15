import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { Button, Card } from '../../components/ui';
import { Navbar } from '../../components/Navbar';

const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Minimum 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/\d/, 'Include at least one number'),
    confirm_password: z.string().min(1, 'Please confirm your password'),
    phone: z.string().optional(),
    college_name: z.string().optional(),
    degree: z.string().min(2, 'Degree is required'),
    department: z.string().min(2, 'Department is required'),
    graduation_year: z.coerce
      .number()
      .int()
      .min(1990, 'Enter a valid year')
      .max(2036, 'Enter a valid graduation year'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: '',
      email: '',
      password: '',
      confirm_password: '',
      phone: '',
      college_name: '',
      degree: 'B.Tech',
      department: 'Computer Science & Engineering',
      graduation_year: 2026,
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerUser({
        ...values,
        phone: values.phone || null,
        college_name: values.college_name || null,
      });
      toast.success('Account created! Welcome to CareerNavigator.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <Navbar />
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card padding="p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7027C8] text-white">
              <UserPlus className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#25213A]">
              Create Your Student Account
            </h1>
            <p className="mt-1 text-sm text-[#77738A]">
              Your profile powers assessments, roadmaps, resumes, and portfolio generation.
            </p>
          </div>

          {serverError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#DC2626]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">Full Name *</label>
              <input {...register('full_name')} className="input-field" placeholder="Priya Nair" />
              {errors.full_name && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                Email Address *
              </label>
              <input
                type="email"
                {...register('email')}
                className="input-field"
                placeholder="priya@university.edu"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">Password *</label>
              <input
                type="password"
                {...register('password')}
                className="input-field"
                placeholder="Min 8 chars, A-Z, a-z, 0-9"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                Confirm Password *
              </label>
              <input
                type="password"
                {...register('confirm_password')}
                className="input-field"
                placeholder="Re-enter password"
              />
              {errors.confirm_password && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.confirm_password.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                Phone Number (Optional)
              </label>
              <input {...register('phone')} className="input-field" placeholder="+91-9876543210" />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                College Name (Optional)
              </label>
              <input
                {...register('college_name')}
                className="input-field"
                placeholder="Your College / University"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">Degree *</label>
              <input
                {...register('degree')}
                className="input-field"
                placeholder="B.Tech / B.Sc / BBA"
              />
              {errors.degree && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.degree.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                Department *
              </label>
              <input
                {...register('department')}
                className="input-field"
                placeholder="Computer Science"
              />
              {errors.department && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.department.message}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#25213A]">
                Graduation Year *
              </label>
              <input
                type="number"
                {...register('graduation_year')}
                className="input-field"
                placeholder="2026"
              />
              {errors.graduation_year && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.graduation_year.message}</p>
              )}
            </div>

            <div className="sm:col-span-2 mt-2">
              <Button type="submit" loading={isSubmitting} className="w-full">
                Create Account & Start Journey
              </Button>
            </div>
          </form>

          <p className="mt-5 text-center text-xs text-[#77738A]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#7027C8] hover:underline">
              Sign in here
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

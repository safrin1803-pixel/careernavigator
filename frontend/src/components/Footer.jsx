import { Link } from 'react-router-dom';
import { Compass, Mail, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#E6D6FF] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7027C8] text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-heading text-lg font-bold text-[#25213A]">
                Career<span className="text-[#7027C8]">Navigator</span>
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#77738A]">
              An integrated student career development platform for transparent career discovery,
              structured learning roadmaps, ATS-aligned resume creation, and employability tracking.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-[#77738A]">
              <ShieldCheck className="h-4 w-4 text-[#7027C8]" />
              <span>Transparent guidance — never fabricated claims or guarantees.</span>
            </div>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-[#25213A]">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#77738A]">
              <li>
                <Link to="/careers" className="hover:text-[#7027C8]">
                  Explore Careers
                </Link>
              </li>
              <li>
                <Link to="/colleges" className="hover:text-[#7027C8]">
                  Colleges & Fees
                </Link>
              </li>
              <li>
                <Link to="/resume-builder" className="hover:text-[#7027C8]">
                  AI Resume Builder
                </Link>
              </li>
              <li>
                <Link to="/assessment" className="hover:text-[#7027C8]">
                  Career Assessment
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-[#25213A]">Access & Support</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#77738A]">
              <li>
                <Link to="/login" className="hover:text-[#7027C8]">
                  Student Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#7027C8]">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-[#7027C8]">
                  Admin Portal
                </Link>
              </li>
              <li className="flex items-center gap-1.5 pt-1">
                <Mail className="h-3.5 w-3.5 text-[#7027C8]" />
                <span>support@careernavigator.edu</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#F8F7FC] pt-6 text-xs text-[#77738A] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} CareerNavigator. All rights reserved.</p>
          <p>Built with React, FastAPI & PostgreSQL.</p>
        </div>
      </div>
    </footer>
  );
}

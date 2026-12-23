import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { PublicStats, UserRole } from '../types';
import { CAMPUS_ASSETS, COMPLAINT_CATEGORIES } from '../lib/constants';
import { apiRequest } from '../lib/api';
import { BrandLogo, CategoryIcon, SafeImage, getCategoryTileClasses } from './ui';

interface LandingPageProps {
  stats: PublicStats | null;
  onOpenAuth: (mode: 'login' | 'register', role?: UserRole) => void;
}

export function LandingPage({ stats, onOpenAuth }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  async function handleContactSubmit(e: FormEvent) {
    e.preventDefault();
    setContactFeedback(null);
    setContactSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          subject: contactSubject,
          message: contactMessage,
        }),
      });
      setContactFeedback({
        type: 'success',
        text: 'Thank you. Your message has been sent to Campus Facilities Support.',
      });
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
    } catch (err) {
      setContactFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send your inquiry.',
      });
    } finally {
      setContactSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#0E1F3A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-8 px-6 py-3.5">
          <a href="#home" className="whitespace-nowrap shrink-0 focus:outline-none">
            <BrandLogo />
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a
              href="#about"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0A3D8F]"
            >
              About
            </a>
            <a
              href="#features"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0A3D8F]"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0A3D8F]"
            >
              How It Works
            </a>
            <a
              href="#contact"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0A3D8F]"
            >
              Contact
            </a>
          </nav>

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="rounded-lg bg-[#0A3D8F] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#083273] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How It Works
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Contact
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login', 'student');
                }}
                className="mt-2 rounded-lg bg-[#0A3D8F] px-4 py-2.5 text-center font-semibold text-white"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Split */}
      <section id="home" className="bg-[#F4F7FB]">
        <div className="mx-auto max-w-[1240px] px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-[#1D75E5]">
                University Facilities &amp; Maintenance Portal
              </p>
              <h1
                className="mt-3 font-display font-extrabold leading-[1.1] tracking-tight text-[#0B2545]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Keep every campus building safe, working, and ready to learn.
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-slate-600">
                FIX CAMPUS connects students, facilities administrators, and maintenance
                technicians on one structured reporting platform. Submit classroom, electrical,
                plumbing, or network issues with photos and track repairs through completion.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register', 'student')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0A3D8F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#083273] whitespace-nowrap cursor-pointer"
                >
                  Create Student Account
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login', 'admin')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#0B2545] transition-colors hover:border-[#0A3D8F] hover:text-[#0A3D8F] whitespace-nowrap cursor-pointer"
                >
                  Staff &amp; Admin Portal
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span>Role-based dashboards</span>
                <span aria-hidden="true">·</span>
                <span>Photo evidence upload</span>
                <span aria-hidden="true">·</span>
                <span>Live status tracking</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                <SafeImage
                  src={CAMPUS_ASSETS.heroBuilding}
                  alt="Modern university academic building and sunlit courtyard"
                  className="h-full w-full object-cover"
                  fallbackTitle="FIX CAMPUS University Academic Center"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B2545]/85 via-[#0B2545]/35 to-transparent p-6">
                  <p className="text-sm font-semibold text-white">
                    Centralized Facilities Operations
                  </p>
                  <p className="mt-1 text-xs text-blue-100">
                    Serving academic halls, residence blocks, laboratories, and libraries.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column Campus Snapshot Row */}
          <div className="mt-10 grid grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 md:grid-cols-4 md:divide-x md:divide-slate-100">
            <div className="md:px-4 first:md:pl-0">
              <p className="text-xs font-medium text-slate-500">Reports Tracked</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#0B2545] tabular-nums">
                {stats ? stats.totalComplaints : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Across campus halls</p>
            </div>
            <div className="md:px-4">
              <p className="text-xs font-medium text-slate-500">Completed Repairs</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#0A3D8F] tabular-nums">
                {stats ? stats.resolvedComplaints : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats ? `${stats.resolutionRate.toFixed(1)}% completion rate` : 'Verified resolution'}
              </p>
            </div>
            <div className="md:px-4">
              <p className="text-xs font-medium text-slate-500">Maintenance Trades</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#0B2545] tabular-nums">
                {stats ? stats.categoriesCount : 8}
              </p>
              <p className="mt-1 text-xs text-slate-500">Dedicated categories</p>
            </div>
            <div className="md:px-4 last:md:pr-0">
              <p className="text-xs font-medium text-slate-500">Active Technicians</p>
              <p className="mt-1 font-display text-3xl font-extrabold text-[#0B2545] tabular-nums">
                {stats ? stats.activeTechnicians : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Covering {stats ? stats.buildingsCovered : 10} buildings
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="mx-auto max-w-[1240px] px-6 py-20">
        <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[300px] overflow-hidden rounded-2xl border border-slate-200/80">
              <SafeImage
                src={CAMPUS_ASSETS.maintenanceTeam}
                alt="University maintenance technician inspecting lecture hall lighting with a tablet"
                className="h-full w-full object-cover"
                fallbackTitle="Campus Maintenance Operations"
              />
            </div>
          </div>
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-sm font-semibold text-[#1D75E5]">About FIX CAMPUS</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B2545]"
              style={{ textWrap: 'balance' }}
            >
              Built for faster response times and clear accountability across university grounds.
            </h2>
            <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-slate-600">
              Paper work orders and unmonitored emails leave students guessing when broken lighting,
              water leaks, or network outages will be fixed. FIX CAMPUS replaces fragmented requests
              with one shared workflow where every report receives a tracking ID, priority level,
              assigned technician, and timestamped maintenance history.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-200 pt-7 sm:grid-cols-3">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0A3D8F]">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-[#0B2545]">
                  Students
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Submit problems with location details and photos, then follow live status updates.
                </p>
              </div>
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0A3D8F]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-[#0B2545]">
                  Administrators
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Review incoming tickets, assign qualified technicians, manage users, and export
                  reports.
                </p>
              </div>
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0A3D8F]">
                  <Wrench className="h-5 w-5" />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-[#0B2545]">
                  Technicians
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Access assigned task details, record repair notes, and mark work completed.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* System Features & Categories */}
      <section id="features" className="border-y border-slate-200/80 bg-[#F4F7FB]">
        <div className="mx-auto max-w-[1240px] px-6 py-20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-[#1D75E5]">Maintenance Coverage</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B2545]">
                Structured reporting for every campus facility need.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('register', 'student')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0A3D8F] hover:text-[#1D75E5] whitespace-nowrap cursor-pointer"
            >
              Submit a report
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COMPLAINT_CATEGORIES.map((category) => (
              <div
                key={category}
                className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-[#93C5FD]"
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${getCategoryTileClasses(category)}`}
                >
                  <CategoryIcon category={category} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold text-[#0B2545]">
                  {category}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {getCategoryDescription(category)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-white p-6">
              <ClipboardCheck className="h-5 w-5 text-[#1D75E5]" />
              <h3 className="mt-3 font-display text-base font-bold text-[#0B2545]">
                Six-stage status workflow
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every ticket progresses clearly through Pending, Approved, Assigned, In Progress,
                Resolved, or Rejected with color-coded labels and audit notes.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-6">
              <Clock className="h-5 w-5 text-[#1D75E5]" />
              <h3 className="mt-3 font-display text-base font-bold text-[#0B2545]">
                Priority-based dispatching
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Flag urgent electrical hazards or water leaks so administrators can dispatch the
                right trade specialist immediately and notify reporters on progress.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-6">
              <CheckCircle2 className="h-5 w-5 text-[#1D75E5]" />
              <h3 className="mt-3 font-display text-base font-bold text-[#0B2545]">
                Exportable maintenance reports
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Administrators can download filtered CSV maintenance reports or print clean
                facility summaries for university budget and operations reviews.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-[1240px] px-6 py-20">
        <div className="max-w-xl">
          <p className="text-sm font-semibold text-[#1D75E5]">How It Works</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B2545]">
            Three straightforward steps from problem discovery to repair.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Submit a Maintenance Report',
              body: 'Sign in as a student, select the category and campus building, describe the issue, and attach a clear photo for faster diagnosis.',
            },
            {
              step: '02',
              title: 'Review & Assign a Technician',
              body: 'Administrators verify incoming requests, filter out duplicates, set status updates, and assign the task to the right campus specialist.',
            },
            {
              step: '03',
              title: 'Resolve & Verify Completion',
              body: 'Technicians inspect the site, log repair notes, and move the ticket through In Progress to Resolved while students receive updates.',
            },
          ].map((item) => (
            <div key={item.step} className="border-t-2 border-[#0A3D8F] pt-5">
              <span className="font-mono text-sm font-semibold text-[#1D75E5]">{item.step}.</span>
              <h3 className="mt-2 font-display text-lg font-bold text-[#0B2545]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="border-t border-slate-200/80 bg-[#F4F7FB]">
        <div className="mx-auto max-w-[1240px] px-6 py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-semibold text-[#1D75E5]">Contact Facilities</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B2545]">
                Need assistance or reporting an urgent safety hazard?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                For emergency power outages, gas odors, or active flooding, call the 24/7 Campus
                Facilities Desk immediately. For general system questions, send us a message.
              </p>

              <div className="mt-8 space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0A3D8F]" />
                  <div>
                    <p className="font-semibold text-[#0B2545]">Facilities Management Office</p>
                    <p className="text-slate-600">Administration Building, Room 104, Main Campus</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#0A3D8F]" />
                  <div>
                    <p className="font-semibold text-[#0B2545]">Maintenance Helpdesk</p>
                    <p className="font-mono text-slate-600">(555) 214-8800</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#0A3D8F]" />
                  <div>
                    <p className="font-semibold text-[#0B2545]">Email Support</p>
                    <p className="text-slate-600">facilities@fixcampus.edu</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8"
              >
                <h3 className="font-display text-lg font-bold text-[#0B2545]">
                  Send an inquiry
                </h3>
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Jordan Taylor"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      University Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="name@university.edu"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    placeholder="Question about residence hall maintenance"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                  />
                </div>
                <div className="mt-4">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    minLength={10}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Tell us how the facilities team can help..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                  />
                </div>

                {contactFeedback && (
                  <p
                    className={`mt-4 rounded-lg px-3.5 py-2.5 text-xs font-medium ${
                      contactFeedback.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {contactFeedback.text}
                  </p>
                )}

                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="rounded-lg bg-[#0A3D8F] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#083273] disabled:opacity-60 cursor-pointer"
                  >
                    {contactSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0B2545] text-blue-100">
        <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-6 px-6 py-10 md:flex-row md:items-center">
          <div>
            <BrandLogo inverted />
            <p className="mt-2 text-xs text-blue-200/80">
              Campus Maintenance and Problem Reporting Management System
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-blue-100/90">
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'student')}
              className="hover:text-white cursor-pointer"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register', 'student')}
              className="hover:text-white cursor-pointer"
            >
              Student Registration
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'admin')}
              className="hover:text-white cursor-pointer"
            >
              Admin Portal
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'technician')}
              className="hover:text-white cursor-pointer"
            >
              Technician Portal
            </button>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1240px] items-center justify-between px-6 py-4 text-xs text-blue-200/70">
            <span>© {new Date().getFullYear()} FIX CAMPUS. All rights reserved.</span>
            <span>University Facilities &amp; Operations</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function getCategoryDescription(category: string): string {
  switch (category) {
    case 'Electricity':
      return 'Lighting outages, flickering fixtures, faulty outlets, and circuit breakers.';
    case 'Water Supply':
      return 'Pipe leaks, low water pressure, clogged drains, and dispenser repairs.';
    case 'Furniture':
      return 'Damaged desks, lecture chairs, lab stools, cabinets, and shelving.';
    case 'Classroom Maintenance':
      return 'Projectors, HDMI ports, whiteboards, podium equipment, and blinds.';
    case 'Washrooms':
      return 'Plumbing fixtures, sensor faucets, partitions, and ventilation fans.';
    case 'Internet and Networking':
      return 'Wi-Fi access point drops, dead Ethernet jacks, and switch issues.';
    case 'Building Maintenance':
      return 'Doors, locks, stair handrails, windows, roofing, and ceiling tiles.';
    default:
      return 'Grounds issues, signage, safety concerns, and miscellaneous requests.';
  }
}

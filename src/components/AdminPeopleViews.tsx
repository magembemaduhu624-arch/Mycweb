import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Download,
  KeyRound,
  Printer,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  ComplaintCategory,
  DashboardStats,
  StudentRecord,
  TechnicianAvailability,
  TechnicianRecord,
} from '../types';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatShortDate,
} from '../lib/constants';
import { apiRequest, downloadCsvReport } from '../lib/api';
import { Avatar } from './ui';
import { CategoryBarsCard, StatusBreakdownCard } from './Charts';

export function ManageStudentsView({ students }: { students: StudentRecord[] }) {
  const [search, setSearch] = useState('');

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId.toLowerCase().includes(search.toLowerCase()) ||
      s.department.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B2545]">Registered Students</h2>
          <p className="text-xs text-slate-500">
            {students.length} students across university departments
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student name, ID, or department..."
          className="w-full max-w-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500">
            <tr>
              <th className="px-6 py-3">Student</th>
              <th className="px-4 py-3">Student ID</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3 text-right">Reports</th>
              <th className="px-4 py-3 text-right">Resolved</th>
              <th className="px-6 py-3 text-right">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((student) => (
              <tr key={student.id} className="hover:bg-slate-50/60">
                <td className="px-6 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar src={student.avatarUrl} name={student.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0B2545]">{student.name}</p>
                      <p className="truncate text-xs text-slate-500">{student.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                  {student.studentId}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600">{student.department}</td>
                <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#0B2545] tabular-nums">
                  {student.complaintCount}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                  {student.resolvedCount}
                </td>
                <td className="px-6 py-3.5 text-right text-xs text-slate-500 tabular-nums">
                  {formatShortDate(student.createdAt)}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                  No students match your search criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ManageTechniciansView({
  technicians,
  onChanged,
}: {
  technicians: TechnicianRecord[];
  onChanged: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState<ComplaintCategory>('Electricity');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reset/Enable login password inline
  const [passwordTargetId, setPasswordTargetId] = useState<string | null>(null);
  const [newTechPassword, setNewTechPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Confirm delete inline
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleAddTechnician(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      await apiRequest('/api/technicians', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, specialty, password, availability: 'Available' }),
      });
      setNotice(`Technician account created for ${name}.`);
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setShowAdd(false);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add technician.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAvailabilityChange(id: string, availability: TechnicianAvailability) {
    setError('');
    try {
      await apiRequest(`/api/technicians/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ availability }),
      });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update availability.');
    }
  }

  async function handleSetPassword(e: FormEvent) {
    e.preventDefault();
    if (!passwordTargetId) return;
    setSavingPass(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/api/technicians/${passwordTargetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newTechPassword }),
      });
      setNotice('Technician login password updated.');
      setPasswordTargetId(null);
      setNewTechPassword('');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to set password.');
    } finally {
      setSavingPass(false);
    }
  }

  async function handleDelete(id: string) {
    setError('');
    try {
      await apiRequest(`/api/technicians/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      setNotice('Technician removed and assigned tasks returned to Approved queue.');
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove technician.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B2545]">Maintenance Technicians</h2>
          <p className="text-xs text-slate-500">
            Manage trade specialists, availability, and login access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0A3D8F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#083273] cursor-pointer whitespace-nowrap"
        >
          {showAdd ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          {showAdd ? 'Close Form' : 'Add Technician'}
        </button>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">{error}</p>
      )}
      {notice && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </p>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddTechnician}
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <h3 className="font-display text-base font-bold text-[#0B2545]">
            Create Technician Profile &amp; Login
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Samuel Carter"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="s.carter@fixcampus.edu"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 214-8910"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Trade Specialty</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value as ComplaintCategory)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-semibold text-slate-700">
                Initial Login Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#0A3D8F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#083273] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Creating...' : 'Save Technician'}
            </button>
          </div>
        </form>
      )}

      {passwordTargetId && (
        <form
          onSubmit={handleSetPassword}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-blue-200 bg-[#EFF6FF] p-4"
        >
          <div className="min-w-[220px] flex-1">
            <label className="block text-xs font-semibold text-[#0A3D8F]">
              Set login password for{' '}
              {technicians.find((t) => t.id === passwordTargetId)?.name || 'technician'}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newTechPassword}
              onChange={(e) => setNewTechPassword(e.target.value)}
              placeholder="Enter new password (min 6 characters)"
              className="mt-1 w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm focus:border-[#1D75E5] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingPass}
            className="rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            {savingPass ? 'Saving...' : 'Save Password'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPasswordTargetId(null);
              setNewTechPassword('');
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3">Technician</th>
                <th className="px-4 py-3">Specialty</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3 text-right">Assigned</th>
                <th className="px-4 py-3 text-right">Resolved</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {technicians.map((tech) => (
                <tr key={tech.id} className="hover:bg-slate-50/60">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar src={tech.avatarUrl} name={tech.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0B2545]">{tech.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {tech.email} · {tech.phone}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                    {tech.specialty}
                  </td>
                  <td className="px-4 py-3.5">
                    <select
                      aria-label={`Availability for ${tech.name}`}
                      value={tech.availability}
                      onChange={(e) =>
                        handleAvailabilityChange(tech.id, e.target.value as TechnicianAvailability)
                      }
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-[#0B2545] focus:border-[#1D75E5] focus:outline-none"
                    >
                      <option value="Available">Available</option>
                      <option value="Busy">Busy</option>
                      <option value="Off Duty">Off Duty</option>
                    </select>
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#0B2545] tabular-nums">
                    {tech.assignedCount}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                    {tech.resolvedCount}
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordTargetId(tech.id);
                          setNewTechPassword('');
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0A3D8F] hover:bg-[#EFF6FF] cursor-pointer whitespace-nowrap"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        {tech.hasAccount ? 'Reset Login' : 'Enable Login'}
                      </button>
                      {confirmDeleteId === tech.id ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(tech.id)}
                          className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(tech.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          aria-label={`Remove ${tech.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function MaintenanceReportsView({ stats }: { stats: DashboardStats }) {
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  async function handleExport() {
    setExporting(true);
    setExportError('');
    try {
      await downloadCsvReport({ status: filterStatus, category: filterCategory });
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-6">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            Maintenance Summary &amp; Export
          </h2>
          <p className="text-xs text-slate-500">
            Generate downloadable CSV spreadsheets or print formatted operational reports.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter report by status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter report by category"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083273] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>
      </div>

      {exportError && (
        <p className="rounded-lg bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {exportError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <StatusBreakdownCard
          counts={{
            Pending: stats.pending,
            Approved: stats.approved,
            Assigned: stats.assigned,
            'In Progress': stats.inProgress,
            Resolved: stats.resolved,
            Rejected: stats.rejected,
          }}
          total={stats.total}
        />
        <CategoryBarsCard items={stats.byCategory} />
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="font-display text-base font-bold text-[#0B2545]">
            Volume by Campus Building
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3">Building</th>
                <th className="px-4 py-3 text-right">Total Reports</th>
                <th className="px-4 py-3 text-right">Resolved</th>
                <th className="px-6 py-3 text-right">Resolution Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.byBuilding.map((row) => {
                const rate = row.total > 0 ? Math.round((row.resolved / row.total) * 100) : 0;
                return (
                  <tr key={row.building} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3 font-medium text-[#0B2545]">{row.building}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {row.total}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-emerald-700 tabular-nums">
                      {row.resolved}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs font-semibold text-[#0A3D8F] tabular-nums">
                      {rate}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

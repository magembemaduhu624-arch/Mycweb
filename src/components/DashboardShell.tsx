import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  ChevronRight,
  ClipboardList,
  Clock,
  FileBarChart2,
  Home,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Users,
  Wrench,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  AuthUser,
  ComplaintRecord,
  DashboardStats,
  NotificationRecord,
  StudentRecord,
  TechnicianRecord,
} from '../types';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatDateTime,
  formatShortDate,
} from '../lib/constants';
import { apiRequest } from '../lib/api';
import {
  Avatar,
  BrandLogo,
  CategoryIcon,
  PriorityLabel,
  StatusLabel,
  getCategoryTileClasses,
} from './ui';
import { CategoryBarsCard, ResolutionDonutCard, StatusBreakdownCard } from './Charts';
import { SubmitComplaintForm } from './SubmitComplaintForm';
import { ComplaintDetailDrawer } from './ComplaintDetailDrawer';
import {
  MaintenanceReportsView,
  ManageStudentsView,
  ManageTechniciansView,
} from './AdminPeopleViews';

type DashboardTab =
  | 'overview'
  | 'submit'
  | 'complaints'
  | 'students'
  | 'technicians'
  | 'reports'
  | 'notifications';

interface DashboardShellProps {
  user: AuthUser;
  onLogout: () => void;
}

export function DashboardShell({ user, onLogout }: DashboardShellProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [donutBuilding, setDonutBuilding] = useState('All');

  // Detail drawer
  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setFetchError('');
    try {
      const requests: Promise<unknown>[] = [
        apiRequest<DashboardStats>('/api/dashboard/stats').then(setStats),
        apiRequest<{ complaints: ComplaintRecord[] }>('/api/complaints').then((r) =>
          setComplaints(r.complaints),
        ),
        apiRequest<{ notifications: NotificationRecord[] }>('/api/notifications').then((r) =>
          setNotifications(r.notifications),
        ),
      ];
      if (user.role === 'admin') {
        requests.push(
          apiRequest<{ students: StudentRecord[] }>('/api/students').then((r) =>
            setStudents(r.students),
          ),
        );
        requests.push(
          apiRequest<{ technicians: TechnicianRecord[] }>('/api/technicians').then((r) =>
            setTechnicians(r.technicians),
          ),
        );
      }
      await Promise.all(requests);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to refresh dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const navItems: { id: DashboardTab; label: string; icon: typeof Home; badge?: number }[] =
    useMemo(() => {
      if (user.role === 'student') {
        return [
          { id: 'overview', label: 'Dashboard', icon: Home },
          { id: 'submit', label: 'Submit Complaint', icon: PlusCircle },
          { id: 'complaints', label: 'My Complaints', icon: ClipboardList },
          { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
        ];
      }
      if (user.role === 'technician') {
        return [
          { id: 'overview', label: 'Dashboard', icon: Home },
          { id: 'complaints', label: 'Assigned Tasks', icon: Wrench },
          { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
        ];
      }
      return [
        { id: 'overview', label: 'Dashboard', icon: Home },
        { id: 'complaints', label: 'Manage Complaints', icon: ClipboardList },
        { id: 'students', label: 'Manage Students', icon: Users },
        { id: 'technicians', label: 'Manage Technicians', icon: Wrench },
        { id: 'reports', label: 'Maintenance Reports', icon: FileBarChart2 },
        { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
      ];
    }, [unreadCount, user.role]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.building.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q)
      );
    });
  }, [complaints, statusFilter, categoryFilter, searchQuery]);

  const buildingOptions = useMemo(() => {
    const names = Array.from(new Set(complaints.map((c) => c.building))).sort();
    return ['All', ...names];
  }, [complaints]);

  const donutStats = useMemo(() => {
    const subset =
      donutBuilding === 'All'
        ? complaints
        : complaints.filter((c) => c.building === donutBuilding);
    const resolved = subset.filter((c) => c.status === 'Resolved').length;
    const open = subset.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
    return { resolved, open };
  }, [complaints, donutBuilding]);

  async function handleMarkAllRead() {
    try {
      await apiRequest('/api/notifications/mark-read', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // ignore non-critical error
    }
  }

  function handleSelectTab(tab: DashboardTab) {
    setActiveTab(tab);
    setSidebarOpen(false);
  }

  const firstName = user.name.split(/\s+/)[0] || user.name;
  const roleTitle =
    user.role === 'admin'
      ? 'Administrator'
      : user.role === 'technician'
        ? 'Technician'
        : 'Student';

  return (
    <div className="min-h-screen bg-[#F4F7FB] lg:flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B2545]/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Deep Blue Navigation Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-[256px] shrink-0 flex-col sidebar-gradient text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 pb-4 pt-6">
          <BrandLogo inverted />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Account Block */}
        <div className="mx-4 mt-2 flex items-center gap-3 rounded-xl bg-white/10 px-3.5 py-3">
          <Avatar src={user.avatarUrl} name={user.name} size="md" />
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-blue-100/90">My Account</p>
            <p className="truncate text-sm font-bold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-blue-100/80">{roleTitle}</p>
          </div>
        </div>

        {/* Menu Links */}
        <nav className="mt-6 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white/18 text-white shadow-xs'
                    : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0A3D8F] tabular-nums">
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight
                    className={`h-3.5 w-3.5 transition-opacity ${
                      active ? 'opacity-100' : 'opacity-40 group-hover:opacity-80'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-white/15 p-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-between rounded-lg bg-white/95 px-3.5 py-2.5 text-sm font-semibold text-[#0A3D8F] transition-colors hover:bg-white cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <LogOut className="h-4 w-4" />
              Log out
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white px-5 py-3.5 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-500">
                  {user.name} · {roleTitle} Portal
                </p>
                <h1 className="truncate font-display text-lg font-extrabold text-[#0B2545] sm:text-xl">
                  {activeTab === 'overview'
                    ? `Welcome Back, ${firstName}`
                    : navItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {(activeTab === 'overview' || activeTab === 'complaints') && (
                <div className="relative hidden md:block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search complaints..."
                    className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20 lg:w-64"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => handleSelectTab('notifications')}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#1D75E5] hover:text-[#0A3D8F] cursor-pointer"
                aria-label="Open notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#1D75E5] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {user.role === 'student' && (
                <button
                  type="button"
                  onClick={() => handleSelectTab('submit')}
                  className="hidden items-center gap-1.5 rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083273] sm:inline-flex whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  New Report
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-6 p-5 lg:p-8">
          {fetchError && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {fetchError}
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-24 animate-pulse rounded-xl bg-white" />
                ))}
              </div>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="h-80 animate-pulse rounded-xl bg-white lg:col-span-8" />
                <div className="h-80 animate-pulse rounded-xl bg-white lg:col-span-4" />
              </div>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && stats && (
                <>
                  {/* Horizontal KPI Strip modeled on reference screenshot */}
                  <section
                    className={`grid grid-cols-2 gap-4 rounded-xl border border-slate-200/80 bg-white p-5 ${
                      user.role === 'admin' ? 'md:grid-cols-3 xl:grid-cols-6' : 'md:grid-cols-4'
                    }`}
                  >
                    <KpiTile
                      icon={<ClipboardList className="h-4.5 w-4.5" />}
                      tone="bg-amber-50 text-amber-700"
                      label={user.role === 'technician' ? 'Assigned Tasks' : 'Total Complaints'}
                      value={stats.total}
                    />
                    <KpiTile
                      icon={<Clock className="h-4.5 w-4.5" />}
                      tone="bg-orange-50 text-orange-700"
                      label={user.role === 'technician' ? 'Awaiting Start' : 'Pending'}
                      value={user.role === 'technician' ? stats.assigned : stats.pending}
                    />
                    <KpiTile
                      icon={<Wrench className="h-4.5 w-4.5" />}
                      tone="bg-sky-50 text-sky-700"
                      label="In Progress"
                      value={stats.inProgress}
                    />
                    <KpiTile
                      icon={<CheckCircle2 className="h-4.5 w-4.5" />}
                      tone="bg-emerald-50 text-emerald-700"
                      label="Resolved"
                      value={stats.resolved}
                    />
                    {user.role === 'admin' && (
                      <>
                        <KpiTile
                          icon={<Users className="h-4.5 w-4.5" />}
                          tone="bg-blue-50 text-blue-700"
                          label="Students"
                          value={stats.totalStudents}
                        />
                        <KpiTile
                          icon={<AlertCircle className="h-4.5 w-4.5" />}
                          tone="bg-indigo-50 text-indigo-700"
                          label="Technicians"
                          value={stats.totalTechnicians}
                        />
                      </>
                    )}
                  </section>

                  {/* Main Split: Maintenance Requests Card + Resolution Donut Card */}
                  <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                    <div className="flex flex-col rounded-xl border border-slate-200/80 bg-white lg:col-span-8">
                      <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
                        <div>
                          <h2 className="font-display text-base font-bold text-[#0B2545]">
                            {user.role === 'technician'
                              ? 'Recent Assigned Tasks'
                              : 'Maintenance Requests'}
                          </h2>
                          <p className="text-xs text-slate-500">
                            Select the blue action button to inspect details, photos, or updates
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectTab('complaints')}
                          className="text-xs font-semibold text-[#1D75E5] hover:text-[#0A3D8F] whitespace-nowrap cursor-pointer"
                        >
                          View all
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[560px] text-left text-sm">
                          <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500">
                            <tr>
                              <th className="px-6 py-2.5">Request</th>
                              <th className="px-4 py-2.5">Location</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-6 py-2.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredComplaints.slice(0, 5).map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50/60">
                                <td className="px-6 py-3.5">
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${getCategoryTileClasses(item.category)}`}
                                    >
                                      <CategoryIcon category={item.category} className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-[11px] font-mono text-slate-500">
                                        {item.code} · {item.category}
                                      </p>
                                      <p className="truncate font-semibold text-[#0B2545]">
                                        {item.title}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3.5">
                                  <p className="truncate text-xs font-medium text-slate-700">
                                    {item.building}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">
                                    {item.location}
                                  </p>
                                </td>
                                <td className="px-4 py-3.5">
                                  <StatusLabel status={item.status} />
                                </td>
                                <td className="px-6 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedComplaintId(item.id)}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#1D75E5] text-white transition-colors hover:bg-[#0A3D8F] cursor-pointer"
                                    aria-label={`Open complaint ${item.code}`}
                                  >
                                    <ArrowRight className="h-4 w-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {filteredComplaints.length === 0 && (
                              <tr>
                                <td colSpan={4} className="px-6 py-10 text-center text-sm text-slate-500">
                                  {user.role === 'student'
                                    ? 'You have not submitted any maintenance complaints yet.'
                                    : user.role === 'technician'
                                      ? 'No maintenance tasks have been assigned to your account yet.'
                                      : 'No maintenance requests match your search.'}
                                  {user.role === 'student' && (
                                    <div className="mt-3">
                                      <button
                                        type="button"
                                        onClick={() => handleSelectTab('submit')}
                                        className="rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                                      >
                                        Submit Your First Report
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-4">
                      <ResolutionDonutCard
                        title="Resolution Rate"
                        subtitle="Completed vs. open requests"
                        resolved={donutStats.resolved}
                        open={donutStats.open}
                        filterValue={donutBuilding}
                        filterOptions={buildingOptions}
                        onFilterChange={setDonutBuilding}
                      />
                    </div>
                  </section>

                  {/* Bottom Analytics Row */}
                  <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-7">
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
                    </div>
                    <div className="lg:col-span-5">
                      <CategoryBarsCard items={stats.byCategory} />
                    </div>
                  </section>
                </>
              )}

              {/* SUBMIT COMPLAINT TAB */}
              {activeTab === 'submit' && user.role === 'student' && (
                <SubmitComplaintForm
                  onSubmitted={() => {
                    loadData();
                  }}
                />
              )}

              {/* ALL / MY / ASSIGNED COMPLAINTS TAB */}
              {activeTab === 'complaints' && (
                <div className="rounded-xl border border-slate-200/80 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B2545]">
                        {user.role === 'student'
                          ? 'My Submitted Complaints'
                          : user.role === 'technician'
                            ? 'Assigned Maintenance Tasks'
                            : 'All Campus Complaints'}
                      </h2>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Showing {filteredComplaints.length} of {complaints.length} records
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search ID, title, room..."
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-[#0B2545] md:hidden"
                      />
                      <select
                        aria-label="Filter by category"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <option value="All">All Categories</option>
                        {COMPLAINT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter by status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <option value="All">All Statuses</option>
                        {COMPLAINT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      {user.role === 'student' && (
                        <button
                          type="button"
                          onClick={() => handleSelectTab('submit')}
                          className="rounded-lg bg-[#0A3D8F] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                        >
                          Submit New
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead className="bg-slate-50/70 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">Complaint ID</th>
                          <th className="px-4 py-3">Problem &amp; Category</th>
                          {user.role !== 'student' && <th className="px-4 py-3">Student</th>}
                          <th className="px-4 py-3">Campus Location</th>
                          <th className="px-4 py-3">Priority</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-6 py-3 text-right">Open</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredComplaints.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50/60">
                            <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#0A3D8F] whitespace-nowrap">
                              {c.code}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${getCategoryTileClasses(c.category)}`}
                                >
                                  <CategoryIcon category={c.category} className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[#0B2545]">{c.title}</p>
                                  <p className="truncate text-xs text-slate-500">
                                    {c.category}
                                    {c.assignedTechnicianName
                                      ? ` · Tech: ${c.assignedTechnicianName}`
                                      : ''}
                                  </p>
                                </div>
                              </div>
                            </td>
                            {user.role !== 'student' && (
                              <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                                {c.studentName}
                              </td>
                            )}
                            <td className="px-4 py-3.5">
                              <p className="truncate text-xs font-medium text-slate-700">
                                {c.building}
                              </p>
                              <p className="truncate text-[11px] text-slate-500">{c.location}</p>
                            </td>
                            <td className="px-4 py-3.5">
                              <PriorityLabel priority={c.priority} />
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                              {formatShortDate(c.createdAt)}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusLabel status={c.status} />
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedComplaintId(c.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#1D75E5] text-white transition-colors hover:bg-[#0A3D8F] cursor-pointer"
                                aria-label={`Inspect ${c.code}`}
                              >
                                <ArrowRight className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {filteredComplaints.length === 0 && (
                          <tr>
                            <td
                              colSpan={user.role !== 'student' ? 8 : 7}
                              className="px-6 py-12 text-center text-sm text-slate-500"
                            >
                              No maintenance complaints match the selected filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ADMIN VIEWS */}
              {activeTab === 'students' && user.role === 'admin' && (
                <ManageStudentsView students={students} />
              )}
              {activeTab === 'technicians' && user.role === 'admin' && (
                <ManageTechniciansView technicians={technicians} onChanged={loadData} />
              )}
              {activeTab === 'reports' && user.role === 'admin' && stats && (
                <MaintenanceReportsView stats={stats} />
              )}

              {/* NOTIFICATIONS TAB */}
              {activeTab === 'notifications' && (
                <div className="rounded-xl border border-slate-200/80 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B2545]">
                        Notifications
                      </h2>
                      <p className="text-xs text-slate-500">
                        {unreadCount > 0
                          ? `${unreadCount} unread updates`
                          : 'You are all caught up'}
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A3D8F] hover:bg-[#EFF6FF] cursor-pointer"
                      >
                        <CheckCheck className="h-4 w-4" />
                        Mark all as read
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="px-6 py-12 text-center text-sm text-slate-500">
                      No notifications yet. Updates about your complaints and tasks will appear here.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {notifications.map((n) => (
                        <li
                          key={n.id}
                          className={`flex flex-wrap items-center justify-between gap-4 px-6 py-4 ${
                            n.read ? 'bg-white' : 'bg-[#F0F7FF]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#0B2545]">{n.title}</p>
                            <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                            <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                              {formatDateTime(n.createdAt)}
                            </p>
                          </div>
                          {n.complaintId && (
                            <button
                              type="button"
                              onClick={() => setSelectedComplaintId(n.complaintId || null)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D75E5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A3D8F] cursor-pointer whitespace-nowrap"
                            >
                              View Report
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Shared Detail & Action Drawer */}
      <ComplaintDetailDrawer
        complaintId={selectedComplaintId}
        user={user}
        technicians={technicians}
        onClose={() => setSelectedComplaintId(null)}
        onUpdated={loadData}
      />
    </div>
  );
}

function KpiTile({
  icon,
  tone,
  label,
  value,
}: {
  icon: React.ReactNode;
  tone: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3.5">
      <span className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="font-display text-2xl font-extrabold text-[#0B2545] tabular-nums">{value}</p>
      </div>
    </div>
  );
}

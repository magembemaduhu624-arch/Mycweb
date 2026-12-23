import type { ComplaintCategory, ComplaintStatus } from '../types';
import { COMPLAINT_STATUSES, STATUS_STYLE_MAP } from '../lib/constants';

export function ResolutionDonutCard({
  title,
  subtitle,
  resolved,
  open,
  filterValue,
  filterOptions,
  onFilterChange,
}: {
  title: string;
  subtitle?: string;
  resolved: number;
  open: number;
  filterValue?: string;
  filterOptions?: string[];
  onFilterChange?: (val: string) => void;
}) {
  const total = resolved + open;
  const resolvedPct = total > 0 ? Math.round((resolved / total) * 1000) / 10 : 0;
  const openPct = total > 0 ? Math.round((open / total) * 1000) / 10 : 0;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (resolvedPct / 100) * circumference;

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200/80 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B2545]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {filterOptions && onFilterChange && (
          <select
            aria-label="Filter resolution rate by building"
            value={filterValue || 'All'}
            onChange={(e) => onFilterChange(e.target.value)}
            className="max-w-[190px] truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1D75E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
          >
            {filterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All Campus Buildings' : opt}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="mt-6 flex flex-1 flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="grid w-full grid-cols-2 gap-4 sm:w-auto sm:grid-cols-1 sm:gap-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Active / Open</p>
            <p className="mt-1 font-display text-xl font-bold text-[#0B2545] tabular-nums">
              {openPct.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-500 tabular-nums">{open} reports</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Resolved</p>
            <p className="mt-1 font-display text-xl font-bold text-[#0A3D8F] tabular-nums">
              {resolvedPct.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-500 tabular-nums">{resolved} reports</p>
          </div>
        </div>

        <div className="relative flex h-[148px] w-[148px] shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 140 140"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={`${resolvedPct.toFixed(1)}% of complaints resolved`}
          >
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="12"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="#1D75E5"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-display text-2xl font-extrabold text-[#0B2545] tabular-nums">
              {resolvedPct.toFixed(0)}%
            </span>
            <span className="text-[11px] font-medium text-slate-500">Resolved</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StatusBreakdownCard({
  counts,
  total,
}: {
  counts: Record<ComplaintStatus, number>;
  total: number;
}) {
  const maxVal = Math.max(1, ...Object.values(counts));

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-6">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B2545]">
            Status Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Breakdown across all six workflow stages
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs font-medium text-slate-500">Total Reports</span>
          <p className="font-display text-xl font-bold text-[#0B2545] tabular-nums">{total}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-[120px_1fr] md:items-end">
        <div className="flex h-[132px] items-end gap-2 border-b border-slate-200 pb-0">
          {COMPLAINT_STATUSES.map((status) => {
            const val = counts[status] || 0;
            const heightPct = val === 0 ? 4 : Math.max(12, Math.round((val / maxVal) * 100));
            return (
              <div key={status} className="group relative flex h-full flex-1 flex-col justify-end">
                <div
                  className="w-full rounded-t-[3px] transition-opacity duration-150 group-hover:opacity-80"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: STATUS_STYLE_MAP[status].hex,
                  }}
                  title={`${status}: ${val}`}
                />
              </div>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {COMPLAINT_STATUSES.map((status) => {
            const val = counts[status] || 0;
            const pct = total > 0 ? (val / total) * 100 : 0;
            const meta = STATUS_STYLE_MAP[status];
            return (
              <div
                key={status}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-[2px] ${meta.swatch}`}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-slate-700">{status}</span>
                </div>
                <div className="flex items-center gap-5 shrink-0 tabular-nums">
                  <span className="font-mono text-xs font-semibold text-[#0B2545]">{val}</span>
                  <span className="w-14 text-right font-mono text-xs text-slate-500">
                    {pct.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CategoryBarsCard({
  items,
}: {
  items: { category: ComplaintCategory; count: number; resolved: number }[];
}) {
  const maxCount = Math.max(1, ...items.map((item) => item.count));
  const sorted = [...items].sort((a, b) => b.count - a.count);

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-6">
      <div className="border-b border-slate-100 pb-4">
        <h3 className="font-display text-base font-bold text-[#0B2545]">
          Maintenance Categories
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Submitted vs. resolved reports by facility area
        </p>
      </div>

      <div className="mt-5 space-y-3.5">
        {sorted.map((item) => {
          const widthPct = item.count === 0 ? 0 : Math.max(6, (item.count / maxCount) * 100);
          const resolvedPct =
            item.count === 0 ? 0 : Math.round((item.resolved / item.count) * 100);
          return (
            <div key={item.category} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700">{item.category}</span>
                <span className="font-mono text-slate-500 tabular-nums">
                  {item.resolved}/{item.count} resolved
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="relative h-full rounded-full bg-[#BFDBFE] transition-all duration-300"
                  style={{ width: `${widthPct}%` }}
                >
                  <div
                    className="h-full rounded-full bg-[#0A3D8F]"
                    style={{ width: `${resolvedPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-5 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-[2px] bg-[#0A3D8F]" aria-hidden="true" />
          Resolved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-[2px] bg-[#BFDBFE]" aria-hidden="true" />
          Total reported
        </span>
      </div>
    </div>
  );
}

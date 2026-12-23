import { useState } from 'react';
import {
  Armchair,
  Bath,
  Building2,
  Droplets,
  HelpCircle,
  Presentation,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import type { ComplaintCategory, ComplaintStatus, PriorityLevel } from '../types';
import { PRIORITY_STYLE_MAP, STATUS_STYLE_MAP } from '../lib/constants';

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
          inverted ? 'bg-white text-[#0A3D8F]' : 'bg-[#0A3D8F] text-white'
        }`}
        aria-hidden="true"
      >
        <Wrench className="h-4.5 w-4.5" strokeWidth={2.3} />
      </span>
      <span
        className={`font-display text-[17px] font-extrabold tracking-tight ${
          inverted ? 'text-white' : 'text-[#0B2545]'
        }`}
      >
        FIX CAMPUS
      </span>
    </span>
  );
}

export function CategoryIcon({
  category,
  className = 'h-4 w-4',
}: {
  category: ComplaintCategory;
  className?: string;
}) {
  switch (category) {
    case 'Electricity':
      return <Zap className={className} />;
    case 'Water Supply':
      return <Droplets className={className} />;
    case 'Furniture':
      return <Armchair className={className} />;
    case 'Classroom Maintenance':
      return <Presentation className={className} />;
    case 'Washrooms':
      return <Bath className={className} />;
    case 'Internet and Networking':
      return <Wifi className={className} />;
    case 'Building Maintenance':
      return <Building2 className={className} />;
    default:
      return <HelpCircle className={className} />;
  }
}

export function getCategoryTileClasses(category: ComplaintCategory): string {
  switch (category) {
    case 'Electricity':
      return 'bg-amber-50 text-amber-700';
    case 'Water Supply':
      return 'bg-sky-50 text-sky-700';
    case 'Furniture':
      return 'bg-orange-50 text-orange-700';
    case 'Classroom Maintenance':
      return 'bg-blue-50 text-blue-700';
    case 'Washrooms':
      return 'bg-cyan-50 text-cyan-700';
    case 'Internet and Networking':
      return 'bg-indigo-50 text-indigo-700';
    case 'Building Maintenance':
      return 'bg-slate-100 text-slate-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

export function StatusLabel({ status }: { status: ComplaintStatus }) {
  const style = STATUS_STYLE_MAP[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-[2px] ${style.swatch}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export function PriorityLabel({ priority }: { priority: PriorityLevel }) {
  const style = PRIORITY_STYLE_MAP[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${style.text}`}>
      <span className={`h-1.5 w-1.5 rounded-[2px] ${style.swatch}`} aria-hidden="true" />
      {priority}
    </span>
  );
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF2FC] to-[#DBEAFE] text-[#0A3D8F] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="h-8 w-8 opacity-60" />
        {fallbackTitle && (
          <span className="mt-2 px-3 text-center text-xs font-medium text-[#0B2545]/75">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Avatar({
  src,
  name,
  size = 'md',
}: {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const sizeClass =
    size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-12 w-12 text-sm' : 'h-10 w-10 text-xs';

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full object-cover object-top ring-1 ring-slate-200`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full bg-[#DCEAFF] font-display font-bold text-[#0A3D8F]`}
      aria-label={name}
    >
      {initials || 'FC'}
    </span>
  );
}

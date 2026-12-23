import type { ComplaintCategory, ComplaintStatus, PriorityLevel } from '../types';

export const CAMPUS_ASSETS = {
  heroBuilding: '/src/assets/images/hero_campus_building_1798013433751.jpg',
  maintenanceTeam: '/src/assets/images/campus_maintenance_team_1798013433465.jpg',
  avatarStudent: '/src/assets/images/avatar_student_1798013435181.jpg',
  avatarAdmin: '/src/assets/images/avatar_admin_1798013434262.jpg',
  avatarTechnician: '/src/assets/images/avatar_technician_1798013433930.jpg',
  sampleLeak: '/src/assets/images/complaint_leak_sample_1798013436250.jpg',
} as const;

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Electricity',
  'Water Supply',
  'Furniture',
  'Classroom Maintenance',
  'Washrooms',
  'Internet and Networking',
  'Building Maintenance',
  'Other Problems',
];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Pending',
  'Approved',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const PRIORITY_LEVELS: PriorityLevel[] = ['Low', 'Medium', 'High', 'Urgent'];

export const CAMPUS_BUILDINGS: string[] = [
  'Science & Engineering Hall',
  'Central Library',
  'Main Academic Block A',
  'Lecture Complex B',
  'North Residence Hall',
  'South Residence Hall',
  'Student Union Center',
  'Computer & IT Center',
  'Campus Sports Pavilion',
  'Administration Building',
];

export const UNIVERSITY_DEPARTMENTS: string[] = [
  'Computer Science & Engineering',
  'Electrical Engineering',
  'Civil & Structural Engineering',
  'Business Administration',
  'Health Sciences',
  'Architecture & Design',
  'Natural Sciences',
  'Humanities & Social Sciences',
];

export const STATUS_STYLE_MAP: Record<
  ComplaintStatus,
  { text: string; bg: string; swatch: string; hex: string }
> = {
  Pending: {
    text: 'text-amber-800',
    bg: 'bg-amber-50',
    swatch: 'bg-amber-500',
    hex: '#F59E0B',
  },
  Approved: {
    text: 'text-sky-800',
    bg: 'bg-sky-50',
    swatch: 'bg-sky-500',
    hex: '#0EA5E9',
  },
  Assigned: {
    text: 'text-indigo-800',
    bg: 'bg-indigo-50',
    swatch: 'bg-indigo-500',
    hex: '#6366F1',
  },
  'In Progress': {
    text: 'text-blue-800',
    bg: 'bg-blue-50',
    swatch: 'bg-blue-600',
    hex: '#2563EB',
  },
  Resolved: {
    text: 'text-emerald-800',
    bg: 'bg-emerald-50',
    swatch: 'bg-emerald-600',
    hex: '#16A34A',
  },
  Rejected: {
    text: 'text-red-800',
    bg: 'bg-red-50',
    swatch: 'bg-red-600',
    hex: '#DC2626',
  },
};

export const PRIORITY_STYLE_MAP: Record<PriorityLevel, { text: string; swatch: string }> = {
  Low: { text: 'text-slate-600', swatch: 'bg-slate-400' },
  Medium: { text: 'text-sky-700', swatch: 'bg-sky-500' },
  High: { text: 'text-amber-700', swatch: 'bg-amber-500' },
  Urgent: { text: 'text-red-700', swatch: 'bg-red-600' },
};

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

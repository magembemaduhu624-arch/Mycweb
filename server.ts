import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

type UserRole = 'student' | 'admin' | 'technician';

type ComplaintCategory =
  | 'Electricity'
  | 'Water Supply'
  | 'Furniture'
  | 'Classroom Maintenance'
  | 'Washrooms'
  | 'Internet and Networking'
  | 'Building Maintenance'
  | 'Other Problems';

type ComplaintStatus =
  | 'Pending'
  | 'Approved'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';
type TechnicianAvailability = 'Available' | 'Busy' | 'Off Duty';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  studentId?: string;
  department?: string;
  phone?: string;
  specialty?: ComplaintCategory;
  avatarUrl?: string;
  createdAt: string;
}

interface StoredTechnician {
  id: string;
  userId?: string;
  name: string;
  email: string;
  specialty: ComplaintCategory;
  phone: string;
  availability: TechnicianAvailability;
  avatarUrl?: string;
  createdAt: string;
}

interface StoredComplaint {
  id: string;
  code: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentNumber?: string;
  category: ComplaintCategory;
  title: string;
  building: string;
  location: string;
  priority: PriorityLevel;
  description: string;
  imageUrl?: string;
  status: ComplaintStatus;
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredAssignment {
  id: string;
  complaintId: string;
  technicianId: string;
  technicianName: string;
  assignedBy: string;
  assignedAt: string;
  notes?: string;
}

interface StoredMaintenanceUpdate {
  id: string;
  complaintId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  previousStatus?: ComplaintStatus;
  newStatus?: ComplaintStatus;
  note: string;
  createdAt: string;
}

interface StoredNotification {
  id: string;
  recipientKey: string;
  title: string;
  message: string;
  complaintId?: string;
  read: boolean;
  createdAt: string;
}

interface StoredContactInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  technicians: StoredTechnician[];
  complaints: StoredComplaint[];
  assignments: StoredAssignment[];
  maintenanceUpdates: StoredMaintenanceUpdate[];
  notifications: StoredNotification[];
  inquiries: StoredContactInquiry[];
  nextComplaintNumber: number;
}

const VALID_CATEGORIES: ComplaintCategory[] = [
  'Electricity',
  'Water Supply',
  'Furniture',
  'Classroom Maintenance',
  'Washrooms',
  'Internet and Networking',
  'Building Maintenance',
  'Other Problems',
];

const VALID_STATUSES: ComplaintStatus[] = [
  'Pending',
  'Approved',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
];

const VALID_PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High', 'Urgent'];
const VALID_AVAILABILITY: TechnicianAvailability[] = ['Available', 'Busy', 'Off Duty'];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'fix_campus_store.json');
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const AVATAR_STUDENT = '/src/assets/images/avatar_student_1798013435181.jpg';
const AVATAR_ADMIN = '/src/assets/images/avatar_admin_1798013434262.jpg';
const AVATAR_TECH = '/src/assets/images/avatar_technician_1798013433930.jpg';
const SAMPLE_LEAK_IMG = '/src/assets/images/complaint_leak_sample_1798013436250.jpg';

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  if (!password || !salt || !storedHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

function verifyPlainSecret(input: string, secret: string): boolean {
  if (!input || !secret) return false;
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

function signToken(payload: { userId: string; role: UserRole; email: string }): string {
  const data = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const body = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${signature}`;
}

function verifyToken(token: string): { userId: string; role: UserRole; email: string; exp: number } | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function seedInitialData(): DatabaseSchema {
  const daysAgo = (days: number, hours = 0) =>
    new Date(Date.now() - (days * 24 + hours) * 60 * 60 * 1000).toISOString();

  const techProfiles: StoredTechnician[] = [
    {
      id: 'tech-1',
      name: 'Liam Brooks',
      email: 'liam.brooks@fixcampus.edu',
      specialty: 'Electricity',
      phone: '(555) 214-8820',
      availability: 'Busy',
      avatarUrl: AVATAR_TECH,
      createdAt: daysAgo(90),
    },
    {
      id: 'tech-2',
      name: 'Elena Morales',
      email: 'elena.morales@fixcampus.edu',
      specialty: 'Water Supply',
      phone: '(555) 214-8842',
      availability: 'Available',
      createdAt: daysAgo(85),
    },
    {
      id: 'tech-3',
      name: 'Marcus Reed',
      email: 'marcus.reed@fixcampus.edu',
      specialty: 'Internet and Networking',
      phone: '(555) 214-8871',
      availability: 'Available',
      createdAt: daysAgo(72),
    },
    {
      id: 'tech-4',
      name: 'Hannah Park',
      email: 'hannah.park@fixcampus.edu',
      specialty: 'Classroom Maintenance',
      phone: '(555) 214-8895',
      availability: 'Busy',
      createdAt: daysAgo(60),
    },
  ];

  const complaints: StoredComplaint[] = [
    {
      id: 'cmp-101',
      code: 'FC-2026-101',
      studentId: 'student-seed-1',
      studentName: 'Maya Patel',
      studentEmail: 'maya.patel@university.edu',
      studentNumber: 'STU-2024-0841',
      category: 'Water Supply',
      title: 'Pipe leak beneath washroom sink',
      building: 'Science & Engineering Hall',
      location: '2nd Floor East Washroom, Sink #2',
      priority: 'Urgent',
      description:
        'Constant water drip from the galvanized drain trap beneath the second sink. Floor tiles are pooling with water and creating a slip hazard between classes.',
      imageUrl: SAMPLE_LEAK_IMG,
      status: 'In Progress',
      assignedTechnicianId: 'tech-2',
      assignedTechnicianName: 'Elena Morales',
      createdAt: daysAgo(2, 5),
      updatedAt: daysAgo(0, 4),
    },
    {
      id: 'cmp-102',
      code: 'FC-2026-102',
      studentId: 'student-seed-2',
      studentName: 'Daniel Okafor',
      studentEmail: 'daniel.okafor@university.edu',
      studentNumber: 'STU-2023-1129',
      category: 'Electricity',
      title: 'Flickering LED panel lights in lecture row',
      building: 'Lecture Complex B',
      location: 'Room B-204, Front Seating Row',
      priority: 'High',
      description:
        'Three overhead LED ceiling panels above the front lecture row flicker continuously after 15 minutes of operation, distracting students during exams.',
      status: 'Assigned',
      assignedTechnicianId: 'tech-1',
      assignedTechnicianName: 'Liam Brooks',
      createdAt: daysAgo(3, 2),
      updatedAt: daysAgo(1, 3),
    },
    {
      id: 'cmp-103',
      code: 'FC-2026-103',
      studentId: 'student-seed-3',
      studentName: 'Sofia Chen',
      studentEmail: 'sofia.chen@university.edu',
      studentNumber: 'STU-2025-0392',
      category: 'Internet and Networking',
      title: 'Wi-Fi access point drops on third floor',
      building: 'Central Library',
      location: '3rd Floor Quiet Study Wing',
      priority: 'High',
      description:
        'Eduroam drops connection every 5 to 10 minutes near tables 14–22 in the north study corner. Multiple laptops affected simultaneously.',
      status: 'Resolved',
      assignedTechnicianId: 'tech-3',
      assignedTechnicianName: 'Marcus Reed',
      createdAt: daysAgo(8),
      updatedAt: daysAgo(5),
    },
    {
      id: 'cmp-104',
      code: 'FC-2026-104',
      studentId: 'student-seed-1',
      studentName: 'Maya Patel',
      studentEmail: 'maya.patel@university.edu',
      studentNumber: 'STU-2024-0841',
      category: 'Furniture',
      title: 'Broken desk hinges in seminar room',
      building: 'Main Academic Block A',
      location: 'Room A-112, Row 4',
      priority: 'Medium',
      description:
        'Four swivel tablet desks along the window aisle have loose brackets and unstable writing surfaces.',
      status: 'Pending',
      createdAt: daysAgo(1, 6),
      updatedAt: daysAgo(1, 6),
    },
    {
      id: 'cmp-105',
      code: 'FC-2026-105',
      studentId: 'student-seed-4',
      studentName: 'Noah Alvarez',
      studentEmail: 'noah.alvarez@university.edu',
      studentNumber: 'STU-2024-0517',
      category: 'Classroom Maintenance',
      title: 'Projector HDMI wall port not detecting laptops',
      building: 'Computer & IT Center',
      location: 'Lab C-301, Instructor Podium',
      priority: 'High',
      description:
        'HDMI input from the podium returns "No Signal" on the ceiling projector. USB-C adapter also tested with two separate laptops.',
      status: 'Approved',
      createdAt: daysAgo(2, 1),
      updatedAt: daysAgo(1, 2),
    },
    {
      id: 'cmp-106',
      code: 'FC-2026-106',
      studentId: 'student-seed-2',
      studentName: 'Daniel Okafor',
      studentEmail: 'daniel.okafor@university.edu',
      studentNumber: 'STU-2023-1129',
      category: 'Washrooms',
      title: 'Sensor faucet continuously running',
      building: 'Student Union Center',
      location: 'Ground Floor West Washroom',
      priority: 'Medium',
      description:
        'The rightmost automatic sink faucet fails to shut off after hand detection, wasting water throughout the day.',
      status: 'Resolved',
      assignedTechnicianId: 'tech-2',
      assignedTechnicianName: 'Elena Morales',
      createdAt: daysAgo(11),
      updatedAt: daysAgo(9),
    },
    {
      id: 'cmp-107',
      code: 'FC-2026-107',
      studentId: 'student-seed-3',
      studentName: 'Sofia Chen',
      studentEmail: 'sofia.chen@university.edu',
      studentNumber: 'STU-2025-0392',
      category: 'Building Maintenance',
      title: 'Loose stairwell handrail bracket',
      building: 'North Residence Hall',
      location: 'Main Stairwell between Floors 2 and 3',
      priority: 'Urgent',
      description:
        'Wall anchor for the steel handrail has pulled slightly out of the masonry near the mid-landing.',
      status: 'In Progress',
      assignedTechnicianId: 'tech-4',
      assignedTechnicianName: 'Hannah Park',
      createdAt: daysAgo(4),
      updatedAt: daysAgo(0, 8),
    },
    {
      id: 'cmp-108',
      code: 'FC-2026-108',
      studentId: 'student-seed-4',
      studentName: 'Noah Alvarez',
      studentEmail: 'noah.alvarez@university.edu',
      studentNumber: 'STU-2024-0517',
      category: 'Other Problems',
      title: 'Duplicate report for courtyard bench paint',
      building: 'Administration Building',
      location: 'South Courtyard Plaza',
      priority: 'Low',
      description: 'Bench near fountain needs minor repainting before graduation week.',
      status: 'Rejected',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(5),
    },
    {
      id: 'cmp-109',
      code: 'FC-2026-109',
      studentId: 'student-seed-1',
      studentName: 'Maya Patel',
      studentEmail: 'maya.patel@university.edu',
      studentNumber: 'STU-2024-0841',
      category: 'Electricity',
      title: 'Outlet strip tripped in reading lounge',
      building: 'Central Library',
      location: '1st Floor Commons Booths',
      priority: 'Medium',
      description:
        'Wall receptacles along booths 3–6 have no power after resetting the GFCI switch once.',
      status: 'Resolved',
      assignedTechnicianId: 'tech-1',
      assignedTechnicianName: 'Liam Brooks',
      createdAt: daysAgo(14),
      updatedAt: daysAgo(12),
    },
    {
      id: 'cmp-110',
      code: 'FC-2026-110',
      studentId: 'student-seed-2',
      studentName: 'Daniel Okafor',
      studentEmail: 'daniel.okafor@university.edu',
      studentNumber: 'STU-2023-1129',
      category: 'Classroom Maintenance',
      title: 'Whiteboard wall mount slightly tilted',
      building: 'Lecture Complex B',
      location: 'Room B-108',
      priority: 'Low',
      description:
        'The lower right corner bracket of the sliding whiteboard has shifted downward by about half an inch.',
      status: 'Pending',
      createdAt: daysAgo(0, 10),
      updatedAt: daysAgo(0, 10),
    },
  ];

  const assignments: StoredAssignment[] = [
    {
      id: 'asg-1',
      complaintId: 'cmp-101',
      technicianId: 'tech-2',
      technicianName: 'Elena Morales',
      assignedBy: 'Campus Facilities Admin',
      assignedAt: daysAgo(1, 18),
      notes: 'Inspect P-trap gasket and shut off local valve if replacement parts are required.',
    },
    {
      id: 'asg-2',
      complaintId: 'cmp-102',
      technicianId: 'tech-1',
      technicianName: 'Liam Brooks',
      assignedBy: 'Campus Facilities Admin',
      assignedAt: daysAgo(1, 3),
      notes: 'Check LED driver voltage between morning lectures.',
    },
    {
      id: 'asg-3',
      complaintId: 'cmp-103',
      technicianId: 'tech-3',
      technicianName: 'Marcus Reed',
      assignedBy: 'Campus Facilities Admin',
      assignedAt: daysAgo(7),
      notes: 'Verify PoE switch port uptime on Floor 3 closet.',
    },
    {
      id: 'asg-4',
      complaintId: 'cmp-107',
      technicianId: 'tech-4',
      technicianName: 'Hannah Park',
      assignedBy: 'Campus Facilities Admin',
      assignedAt: daysAgo(3),
      notes: 'Cordon off landing briefly while re-anchoring bracket.',
    },
  ];

  const maintenanceUpdates: StoredMaintenanceUpdate[] = [
    {
      id: 'upd-1',
      complaintId: 'cmp-101',
      authorId: 'tech-2',
      authorName: 'Elena Morales',
      authorRole: 'technician',
      previousStatus: 'Assigned',
      newStatus: 'In Progress',
      note: 'Isolated supply valve under sink #2 and ordered a new brass slip-joint washer. Area dried and cone placed.',
      createdAt: daysAgo(0, 4),
    },
    {
      id: 'upd-2',
      complaintId: 'cmp-103',
      authorId: 'tech-3',
      authorName: 'Marcus Reed',
      authorRole: 'technician',
      previousStatus: 'In Progress',
      newStatus: 'Resolved',
      note: 'Replaced degraded Cat6 patch cable on Library AP-3N and updated firmware. Signal stability verified over 45 minutes.',
      createdAt: daysAgo(5),
    },
    {
      id: 'upd-3',
      complaintId: 'cmp-107',
      authorId: 'tech-4',
      authorName: 'Hannah Park',
      authorRole: 'technician',
      previousStatus: 'Assigned',
      newStatus: 'In Progress',
      note: 'Inspected concrete wall anchor. Drilling deeper sleeve anchors for reinforcement today.',
      createdAt: daysAgo(0, 8),
    },
    {
      id: 'upd-4',
      complaintId: 'cmp-108',
      authorId: 'admin-system',
      authorName: 'Campus Facilities Admin',
      authorRole: 'admin',
      previousStatus: 'Pending',
      newStatus: 'Rejected',
      note: 'Duplicate entry — already scheduled under seasonal grounds repainting batch.',
      createdAt: daysAgo(5),
    },
    {
      id: 'upd-5',
      complaintId: 'cmp-106',
      authorId: 'tech-2',
      authorName: 'Elena Morales',
      authorRole: 'technician',
      previousStatus: 'In Progress',
      newStatus: 'Resolved',
      note: 'Replaced solenoid cartridge and cleaned infrared sensor window. Auto shut-off restored.',
      createdAt: daysAgo(9),
    },
    {
      id: 'upd-6',
      complaintId: 'cmp-109',
      authorId: 'tech-1',
      authorName: 'Liam Brooks',
      authorRole: 'technician',
      previousStatus: 'In Progress',
      newStatus: 'Resolved',
      note: 'Reset branch breaker and replaced faulty daisy-chained GFCI outlet in booth #4.',
      createdAt: daysAgo(12),
    },
  ];

  const notifications: StoredNotification[] = [
    {
      id: 'ntf-1',
      recipientKey: 'all_admins',
      title: 'New complaint awaiting review',
      message: 'FC-2026-110 reported in Lecture Complex B (Room B-108) by Daniel Okafor.',
      complaintId: 'cmp-110',
      read: false,
      createdAt: daysAgo(0, 10),
    },
    {
      id: 'ntf-2',
      recipientKey: 'all_admins',
      title: 'Urgent plumbing repair in progress',
      message: 'Elena Morales started work on FC-2026-101 in Science & Engineering Hall.',
      complaintId: 'cmp-101',
      read: false,
      createdAt: daysAgo(0, 4),
    },
    {
      id: 'ntf-3',
      recipientKey: 'student-seed-1',
      title: 'Technician update on FC-2026-101',
      message: 'Elena Morales updated your report status to In Progress.',
      complaintId: 'cmp-101',
      read: false,
      createdAt: daysAgo(0, 4),
    },
  ];

  return {
    users: [],
    technicians: techProfiles,
    complaints,
    assignments,
    maintenanceUpdates,
    notifications,
    inquiries: [],
    nextComplaintNumber: 111,
  };
}

let db: DatabaseSchema = loadDatabase();

function loadDatabase(): DatabaseSchema {
  ensureDirs();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (parsed && Array.isArray(parsed.complaints) && Array.isArray(parsed.users)) {
        return parsed;
      }
    } catch (err) {
      console.error('Failed to read store file, initializing fresh store:', err);
    }
  }
  const seeded = seedInitialData();
  saveDatabase(seeded);
  return seeded;
}

function saveDatabase(data: DatabaseSchema = db): void {
  ensureDirs();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
    department: user.department,
    phone: user.phone,
    specialty: user.specialty,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  };
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hasSavedAdmin(): boolean {
  return db.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
}

function isEmailValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function cleanMultilineText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function detectImageFormat(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WebP: RIFF .... WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function saveBase64Image(dataUrl: string): string | null {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  const declaredMime = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');
  const MAX_BYTES = 4 * 1024 * 1024;
  if (buffer.length === 0 || buffer.length > MAX_BYTES) return null;
  const detected = detectImageFormat(buffer);
  if (!detected || detected.mime !== declaredMime) return null;
  ensureDirs();
  const fileName = `${crypto.randomUUID()}.${detected.ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, fileName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) return null;
  fs.writeFileSync(targetPath, buffer);
  return `/api/uploads/${fileName}`;
}

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function computeStats(complaints: StoredComplaint[]) {
  const counts: Record<ComplaintStatus, number> = {
    Pending: 0,
    Approved: 0,
    Assigned: 0,
    'In Progress': 0,
    Resolved: 0,
    Rejected: 0,
  };
  const catMap = new Map<ComplaintCategory, { count: number; resolved: number }>();
  for (const cat of VALID_CATEGORIES) {
    catMap.set(cat, { count: 0, resolved: 0 });
  }
  const bldgMap = new Map<string, { total: number; resolved: number }>();

  for (const c of complaints) {
    counts[c.status] = (counts[c.status] || 0) + 1;
    const catEntry = catMap.get(c.category) || { count: 0, resolved: 0 };
    catEntry.count += 1;
    if (c.status === 'Resolved') catEntry.resolved += 1;
    catMap.set(c.category, catEntry);

    const bldgEntry = bldgMap.get(c.building) || { total: 0, resolved: 0 };
    bldgEntry.total += 1;
    if (c.status === 'Resolved') bldgEntry.resolved += 1;
    bldgMap.set(c.building, bldgEntry);
  }

  const actionableTotal = complaints.length - counts.Rejected;
  const resolutionRate =
    actionableTotal > 0 ? Math.round((counts.Resolved / actionableTotal) * 1000) / 10 : 0;

  const studentUserIds = new Set(db.users.filter((u) => u.role === 'student').map((u) => u.id));
  for (const c of complaints) {
    studentUserIds.add(c.studentId);
  }

  return {
    total: complaints.length,
    pending: counts.Pending,
    approved: counts.Approved,
    assigned: counts.Assigned,
    inProgress: counts['In Progress'],
    resolved: counts.Resolved,
    rejected: counts.Rejected,
    resolutionRate,
    totalStudents: studentUserIds.size,
    totalTechnicians: db.technicians.length,
    byCategory: VALID_CATEGORIES.map((category) => ({
      category,
      count: catMap.get(category)?.count || 0,
      resolved: catMap.get(category)?.resolved || 0,
    })),
    byBuilding: Array.from(bldgMap.entries())
      .map(([building, info]) => ({ building, total: info.total, resolved: info.resolved }))
      .sort((a, b) => b.total - a.total),
  };
}

function getAllStudentsMerged() {
  const map = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      studentId: string;
      department: string;
      phone?: string;
      avatarUrl?: string;
      complaintCount: number;
      resolvedCount: number;
      createdAt: string;
    }
  >();

  // Registered student accounts
  for (const u of db.users) {
    if (u.role !== 'student') continue;
    map.set(u.id, {
      id: u.id,
      name: u.name,
      email: u.email,
      studentId: u.studentId || 'STU-PENDING',
      department: u.department || 'General Studies',
      phone: u.phone,
      avatarUrl: u.avatarUrl || AVATAR_STUDENT,
      complaintCount: 0,
      resolvedCount: 0,
      createdAt: u.createdAt,
    });
  }

  // Ensure seeded complaint reporters appear cleanly in the directory
  const seededDepts: Record<string, string> = {
    'student-seed-1': 'Civil & Structural Engineering',
    'student-seed-2': 'Electrical Engineering',
    'student-seed-3': 'Computer Science & Engineering',
    'student-seed-4': 'Architecture & Design',
  };

  for (const c of db.complaints) {
    let entry = map.get(c.studentId);
    if (!entry) {
      entry = {
        id: c.studentId,
        name: c.studentName,
        email: c.studentEmail,
        studentId: c.studentNumber || 'STU-2024-0000',
        department: seededDepts[c.studentId] || 'General Studies',
        avatarUrl: c.studentId === 'student-seed-1' ? AVATAR_STUDENT : undefined,
        complaintCount: 0,
        resolvedCount: 0,
        createdAt: c.createdAt,
      };
      map.set(c.studentId, entry);
    }
    entry.complaintCount += 1;
    if (c.status === 'Resolved') entry.resolvedCount += 1;
  }

  return Array.from(map.values()).sort((a, b) => b.complaintCount - a.complaintCount);
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  let user = db.users.find((u) => u.id === decoded.userId);
  if (!user && decoded.role === 'admin' && getEnvAdminPasscode() && decoded.userId === 'env-admin') {
    user = {
      id: 'env-admin',
      name: 'Campus Administrator',
      email: decoded.email,
      passwordHash: '',
      passwordSalt: '',
      role: 'admin',
      avatarUrl: AVATAR_ADMIN,
      createdAt: new Date().toISOString(),
    };
  }

  if (!user) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }

  req.authUser = user;
  next();
}

function requireRole(roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    next();
  };
}

function getTechnicianForUser(user: StoredUser): StoredTechnician | undefined {
  return db.technicians.find(
    (t) => t.userId === user.id || t.email.toLowerCase() === user.email.toLowerCase(),
  );
}

function canViewComplaint(user: StoredUser, complaint: StoredComplaint): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'student') return complaint.studentId === user.id;
  if (user.role === 'technician') {
    const tech = getTechnicianForUser(user);
    return Boolean(tech && complaint.assignedTechnicianId === tech.id);
  }
  return false;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '6mb' }));

// Security headers on API responses
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public health & stats endpoints
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/stats/public', (_req, res) => {
  const stats = computeStats(db.complaints);
  res.json({
    totalComplaints: stats.total,
    resolvedComplaints: stats.resolved,
    resolutionRate: stats.resolutionRate,
    activeTechnicians: db.technicians.length,
    buildingsCovered: Math.max(stats.byBuilding.length, 10),
    categoriesCount: VALID_CATEGORIES.length,
  });
});

app.post('/api/contact', (req, res) => {
  const name = cleanText(req.body?.name, 100);
  const email = cleanText(req.body?.email, 160).toLowerCase();
  const subject = cleanText(req.body?.subject, 140);
  const message = cleanMultilineText(req.body?.message, 1200);

  if (!name || !isEmailValid(email) || !subject || message.length < 10) {
    res.status(400).json({ error: 'Please complete all fields with a valid email address.' });
    return;
  }

  const inquiry: StoredContactInquiry = {
    id: `inq-${crypto.randomUUID()}`,
    name,
    email,
    subject,
    message,
    createdAt: new Date().toISOString(),
  };
  db.inquiries.unshift(inquiry);
  db.notifications.unshift({
    id: `ntf-${crypto.randomUUID()}`,
    recipientKey: 'all_admins',
    title: `Campus inquiry: ${subject}`,
    message: `From ${name} (${email}).`,
    read: false,
    createdAt: inquiry.createdAt,
  });
  saveDatabase();
  res.status(201).json({ ok: true, id: inquiry.id });
});

// Safely serve uploaded complaint images
app.get('/api/uploads/:filename', (req, res) => {
  const safeName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(safeName)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, safeName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// Auth routes
app.get('/api/auth/admin-status', (_req, res) => {
  const envConfigured = Boolean(getEnvAdminPasscode());
  const claimed = hasSavedAdmin();
  res.json({
    setupRequired: !envConfigured && !claimed,
    envOverride: envConfigured,
  });
});

app.post('/api/auth/setup-admin', (req, res) => {
  if (getEnvAdminPasscode() || hasSavedAdmin()) {
    res.status(409).json({
      error: 'Administrator account is already configured. Please sign in instead.',
    });
    return;
  }
  const name = cleanText(req.body?.name, 100);
  const email = cleanText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !isEmailValid(email) || password.length < 8) {
    res.status(400).json({
      error: 'Provide your name, a valid email, and a password of at least 8 characters.',
    });
    return;
  }

  const { salt, hash } = hashPassword(password);
  const adminUser: StoredUser = {
    id: `admin-${crypto.randomUUID()}`,
    name,
    email,
    passwordHash: hash,
    passwordSalt: salt,
    role: 'admin',
    department: 'Facilities & Operations',
    avatarUrl: AVATAR_ADMIN,
    createdAt: new Date().toISOString(),
  };

  db.users.push(adminUser);
  saveDatabase();

  const token = signToken({ userId: adminUser.id, role: 'admin', email: adminUser.email });
  res.status(201).json({ token, user: sanitizeUser(adminUser) });
});

app.post('/api/auth/register', (req, res) => {
  const name = cleanText(req.body?.name, 100);
  const email = cleanText(req.body?.email, 160).toLowerCase();
  const studentId = cleanText(req.body?.studentId, 40).toUpperCase();
  const department = cleanText(req.body?.department, 100);
  const phone = cleanText(req.body?.phone, 30);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !isEmailValid(email) || !studentId || !department || password.length < 6) {
    res.status(400).json({
      error: 'Complete all required fields. Password must be at least 6 characters.',
    });
    return;
  }

  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  const student: StoredUser = {
    id: `stu-${crypto.randomUUID()}`,
    name,
    email,
    passwordHash: hash,
    passwordSalt: salt,
    role: 'student',
    studentId,
    department,
    phone: phone || undefined,
    avatarUrl: AVATAR_STUDENT,
    createdAt: new Date().toISOString(),
  };

  db.users.push(student);
  db.notifications.unshift({
    id: `ntf-${crypto.randomUUID()}`,
    recipientKey: student.id,
    title: 'Welcome to FIX CAMPUS',
    message: 'Your student account is ready. Submit a maintenance report anytime.',
    read: false,
    createdAt: new Date().toISOString(),
  });
  saveDatabase();

  const token = signToken({ userId: student.id, role: 'student', email: student.email });
  res.status(201).json({ token, user: sanitizeUser(student) });
});

app.post('/api/auth/login', (req, res) => {
  const email = cleanText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const requestedRole = req.body?.role as UserRole | undefined;

  if (!isEmailValid(email) || !password) {
    res.status(400).json({ error: 'Enter a valid email address and password.' });
    return;
  }

  // Allow environment-configured ADMIN_PASSCODE override for admin role
  const envPasscode = getEnvAdminPasscode();
  if (requestedRole === 'admin' && envPasscode && verifyPlainSecret(password, envPasscode)) {
    const existingAdmin = db.users.find((u) => u.role === 'admin' && u.email.toLowerCase() === email);
    const adminProfile = existingAdmin || {
      id: 'env-admin',
      name: 'Campus Administrator',
      email,
      passwordHash: '',
      passwordSalt: '',
      role: 'admin' as UserRole,
      department: 'Facilities & Operations',
      avatarUrl: AVATAR_ADMIN,
      createdAt: new Date().toISOString(),
    };
    const token = signToken({ userId: adminProfile.id, role: 'admin', email: adminProfile.email });
    res.json({ token, user: sanitizeUser(adminProfile) });
    return;
  }

  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email address or password.' });
    return;
  }

  if (requestedRole && user.role !== requestedRole) {
    res.status(403).json({
      error: `This account is registered as a ${user.role}. Please switch to the ${user.role} tab to sign in.`,
    });
    return;
  }

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: sanitizeUser(req.authUser!) });
});

// Dashboard stats
app.get('/api/dashboard/stats', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  let scoped = db.complaints;
  if (user.role === 'student') {
    scoped = db.complaints.filter((c) => c.studentId === user.id);
  } else if (user.role === 'technician') {
    const tech = getTechnicianForUser(user);
    scoped = tech ? db.complaints.filter((c) => c.assignedTechnicianId === tech.id) : [];
  }
  res.json(computeStats(scoped));
});

// Complaints CRUD
app.get('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  let list = db.complaints.filter((c) => canViewComplaint(user, c));

  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const categoryFilter = typeof req.query.category === 'string' ? req.query.category : '';
  const buildingFilter = typeof req.query.building === 'string' ? req.query.building : '';
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  if (statusFilter && statusFilter !== 'All') {
    list = list.filter((c) => c.status === statusFilter);
  }
  if (categoryFilter && categoryFilter !== 'All') {
    list = list.filter((c) => c.category === categoryFilter);
  }
  if (buildingFilter && buildingFilter !== 'All') {
    list = list.filter((c) => c.building === buildingFilter);
  }
  if (search) {
    list = list.filter(
      (c) =>
        c.code.toLowerCase().includes(search) ||
        c.title.toLowerCase().includes(search) ||
        c.location.toLowerCase().includes(search) ||
        c.building.toLowerCase().includes(search) ||
        c.studentName.toLowerCase().includes(search) ||
        c.category.toLowerCase().includes(search),
    );
  }

  const sorted = [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
  res.json({ complaints: sorted });
});

app.get('/api/complaints/:id', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const complaint = db.complaints.find((c) => c.id === req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  if (!canViewComplaint(user, complaint)) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const updates = db.maintenanceUpdates
    .filter((u) => u.complaintId === complaint.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const assignments = db.assignments
    .filter((a) => a.complaintId === complaint.id)
    .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());
  res.json({ complaint, updates, assignments });
});

app.post('/api/complaints', requireAuth, requireRole(['student', 'admin']), (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const title = cleanText(req.body?.title, 120);
  const category = req.body?.category as ComplaintCategory;
  const building = cleanText(req.body?.building, 100);
  const location = cleanText(req.body?.location, 140);
  const priority = (req.body?.priority || 'Medium') as PriorityLevel;
  const description = cleanMultilineText(req.body?.description, 1500);
  const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';

  if (!title || title.length < 4) {
    res.status(400).json({ error: 'Please provide a brief problem title (at least 4 characters).' });
    return;
  }
  if (!VALID_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Please select a valid maintenance category.' });
    return;
  }
  if (!building || !location) {
    res.status(400).json({ error: 'Please specify both the campus building and room/location.' });
    return;
  }
  if (!VALID_PRIORITIES.includes(priority)) {
    res.status(400).json({ error: 'Please select a valid priority level.' });
    return;
  }
  if (description.length < 10) {
    res.status(400).json({ error: 'Please describe the problem in at least 10 characters.' });
    return;
  }

  let savedImageUrl: string | undefined;
  if (imageDataUrl) {
    const uploaded = saveBase64Image(imageDataUrl);
    if (!uploaded) {
      res.status(400).json({
        error: 'Invalid image attachment. Upload a JPEG, PNG, or WebP file under 4 MB.',
      });
      return;
    }
    savedImageUrl = uploaded;
  }

  const now = new Date().toISOString();
  const code = `FC-2026-${db.nextComplaintNumber++}`;
  const complaint: StoredComplaint = {
    id: `cmp-${crypto.randomUUID()}`,
    code,
    studentId: user.id,
    studentName: user.name,
    studentEmail: user.email,
    studentNumber: user.studentId,
    category,
    title,
    building,
    location,
    priority,
    description,
    imageUrl: savedImageUrl,
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  };

  db.complaints.unshift(complaint);
  db.maintenanceUpdates.unshift({
    id: `upd-${crypto.randomUUID()}`,
    complaintId: complaint.id,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.role,
    newStatus: 'Pending',
    note: 'Complaint submitted and awaiting administrator review.',
    createdAt: now,
  });
  db.notifications.unshift({
    id: `ntf-${crypto.randomUUID()}`,
    recipientKey: 'all_admins',
    title: `New ${priority.toLowerCase()} priority report`,
    message: `${code}: ${title} (${building} — ${location}).`,
    complaintId: complaint.id,
    read: false,
    createdAt: now,
  });
  saveDatabase();

  res.status(201).json({ complaint });
});

app.patch('/api/complaints/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const complaint = db.complaints.find((c) => c.id === req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }

  const newStatus = req.body?.status as ComplaintStatus;
  const note = cleanMultilineText(req.body?.note, 800);

  if (!VALID_STATUSES.includes(newStatus)) {
    res.status(400).json({ error: 'Invalid complaint status.' });
    return;
  }

  if (user.role === 'student') {
    res.status(403).json({ error: 'Students cannot update complaint statuses.' });
    return;
  }

  if (user.role === 'technician') {
    const tech = getTechnicianForUser(user);
    if (!tech || complaint.assignedTechnicianId !== tech.id) {
      res.status(403).json({ error: 'You can only update tasks assigned to you.' });
      return;
    }
    if (!['In Progress', 'Resolved'].includes(newStatus)) {
      res.status(403).json({
        error: 'Technicians may update assigned tasks to In Progress or Resolved.',
      });
      return;
    }
  }

  const previousStatus = complaint.status;
  complaint.status = newStatus;
  complaint.updatedAt = new Date().toISOString();

  db.maintenanceUpdates.unshift({
    id: `upd-${crypto.randomUUID()}`,
    complaintId: complaint.id,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.role,
    previousStatus,
    newStatus,
    note: note || `Status updated from ${previousStatus} to ${newStatus}.`,
    createdAt: complaint.updatedAt,
  });

  db.notifications.unshift({
    id: `ntf-${crypto.randomUUID()}`,
    recipientKey: complaint.studentId,
    title: `${complaint.code} is now ${newStatus}`,
    message: note || `${user.name} changed your complaint status to ${newStatus}.`,
    complaintId: complaint.id,
    read: false,
    createdAt: complaint.updatedAt,
  });

  if (user.role === 'technician') {
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID()}`,
      recipientKey: 'all_admins',
      title: `Task ${complaint.code} marked ${newStatus}`,
      message: `${user.name}: ${note || 'Progress updated.'}`,
      complaintId: complaint.id,
      read: false,
      createdAt: complaint.updatedAt,
    });
  }

  saveDatabase();
  res.json({ complaint });
});

app.post(
  '/api/complaints/:id/assign',
  requireAuth,
  requireRole(['admin']),
  (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const complaint = db.complaints.find((c) => c.id === req.params.id);
    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const technicianId = cleanText(req.body?.technicianId, 80);
    const notes = cleanMultilineText(req.body?.notes, 600);
    const tech = db.technicians.find((t) => t.id === technicianId);
    if (!tech) {
      res.status(404).json({ error: 'Selected technician was not found.' });
      return;
    }

    const previousStatus = complaint.status;
    const now = new Date().toISOString();
    complaint.assignedTechnicianId = tech.id;
    complaint.assignedTechnicianName = tech.name;
    if (complaint.status === 'Pending' || complaint.status === 'Approved' || complaint.status === 'Rejected') {
      complaint.status = 'Assigned';
    }
    complaint.updatedAt = now;

    db.assignments.unshift({
      id: `asg-${crypto.randomUUID()}`,
      complaintId: complaint.id,
      technicianId: tech.id,
      technicianName: tech.name,
      assignedBy: user.name,
      assignedAt: now,
      notes: notes || undefined,
    });

    db.maintenanceUpdates.unshift({
      id: `upd-${crypto.randomUUID()}`,
      complaintId: complaint.id,
      authorId: user.id,
      authorName: user.name,
      authorRole: 'admin',
      previousStatus,
      newStatus: complaint.status,
      note: notes
        ? `Assigned to ${tech.name} (${tech.specialty}). Instructions: ${notes}`
        : `Assigned to ${tech.name} (${tech.specialty}).`,
      createdAt: now,
    });

    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID()}`,
      recipientKey: complaint.studentId,
      title: `Technician assigned to ${complaint.code}`,
      message: `${tech.name} (${tech.specialty}) has been assigned to resolve your report.`,
      complaintId: complaint.id,
      read: false,
      createdAt: now,
    });

    if (tech.userId) {
      db.notifications.unshift({
        id: `ntf-${crypto.randomUUID()}`,
        recipientKey: tech.userId,
        title: `New task assigned: ${complaint.code}`,
        message: `${complaint.title} at ${complaint.building} (${complaint.location}).`,
        complaintId: complaint.id,
        read: false,
        createdAt: now,
      });
    }

    saveDatabase();
    res.json({ complaint });
  },
);

app.post('/api/complaints/:id/notes', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const complaint = db.complaints.find((c) => c.id === req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  if (!canViewComplaint(user, complaint)) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  const note = cleanMultilineText(req.body?.note, 800);
  if (note.length < 3) {
    res.status(400).json({ error: 'Please write a short note (at least 3 characters).' });
    return;
  }

  const update: StoredMaintenanceUpdate = {
    id: `upd-${crypto.randomUUID()}`,
    complaintId: complaint.id,
    authorId: user.id,
    authorName: user.name,
    authorRole: user.role,
    note,
    createdAt: new Date().toISOString(),
  };

  complaint.updatedAt = update.createdAt;
  db.maintenanceUpdates.unshift(update);
  saveDatabase();

  res.status(201).json({ update });
});

app.delete(
  '/api/complaints/:id',
  requireAuth,
  requireRole(['admin']),
  (req: AuthedRequest, res) => {
    const idx = db.complaints.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    const [removed] = db.complaints.splice(idx, 1);
    db.assignments = db.assignments.filter((a) => a.complaintId !== removed.id);
    db.maintenanceUpdates = db.maintenanceUpdates.filter((u) => u.complaintId !== removed.id);
    db.notifications = db.notifications.filter((n) => n.complaintId !== removed.id);

    if (removed.imageUrl && removed.imageUrl.startsWith('/api/uploads/')) {
      const fileName = path.basename(removed.imageUrl);
      const resolved = path.resolve(UPLOADS_DIR, fileName);
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        try {
          fs.unlinkSync(resolved);
        } catch {
          // ignore cleanup failure
        }
      }
    }

    saveDatabase();
    res.json({ ok: true });
  },
);

// Admin: Students & Technicians management
app.get('/api/students', requireAuth, requireRole(['admin']), (_req, res) => {
  res.json({ students: getAllStudentsMerged() });
});

app.get('/api/technicians', requireAuth, requireRole(['admin']), (_req, res) => {
  const enriched = db.technicians.map((tech) => {
    const tasks = db.complaints.filter((c) => c.assignedTechnicianId === tech.id);
    const hasAccount = db.users.some(
      (u) => u.role === 'technician' && (u.id === tech.userId || u.email.toLowerCase() === tech.email.toLowerCase()),
    );
    return {
      ...tech,
      hasAccount,
      assignedCount: tasks.length,
      inProgressCount: tasks.filter((t) => t.status === 'In Progress' || t.status === 'Assigned').length,
      resolvedCount: tasks.filter((t) => t.status === 'Resolved').length,
    };
  });
  res.json({ technicians: enriched });
});

app.post('/api/technicians', requireAuth, requireRole(['admin']), (req, res) => {
  const name = cleanText(req.body?.name, 100);
  const email = cleanText(req.body?.email, 160).toLowerCase();
  const specialty = req.body?.specialty as ComplaintCategory;
  const phone = cleanText(req.body?.phone, 30);
  const availability = (req.body?.availability || 'Available') as TechnicianAvailability;
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || !isEmailValid(email) || !VALID_CATEGORIES.includes(specialty) || !phone) {
    res.status(400).json({ error: 'Please complete name, email, specialty, and phone number.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Set an initial password of at least 6 characters.' });
    return;
  }
  if (!VALID_AVAILABILITY.includes(availability)) {
    res.status(400).json({ error: 'Invalid availability status.' });
    return;
  }
  if (
    db.users.some((u) => u.email.toLowerCase() === email) ||
    db.technicians.some((t) => t.email.toLowerCase() === email)
  ) {
    res.status(409).json({ error: 'A user or technician with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);
  const userRecord: StoredUser = {
    id: `techusr-${crypto.randomUUID()}`,
    name,
    email,
    passwordHash: hash,
    passwordSalt: salt,
    role: 'technician',
    phone,
    specialty,
    avatarUrl: AVATAR_TECH,
    createdAt: now,
  };

  const techRecord: StoredTechnician = {
    id: `tech-${crypto.randomUUID()}`,
    userId: userRecord.id,
    name,
    email,
    specialty,
    phone,
    availability,
    avatarUrl: AVATAR_TECH,
    createdAt: now,
  };

  db.users.push(userRecord);
  db.technicians.unshift(techRecord);
  saveDatabase();

  res.status(201).json({
    technician: {
      ...techRecord,
      hasAccount: true,
      assignedCount: 0,
      inProgressCount: 0,
      resolvedCount: 0,
    },
  });
});

app.patch('/api/technicians/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const tech = db.technicians.find((t) => t.id === req.params.id);
  if (!tech) {
    res.status(404).json({ error: 'Technician not found.' });
    return;
  }

  if (req.body?.availability && VALID_AVAILABILITY.includes(req.body.availability)) {
    tech.availability = req.body.availability;
  }
  if (req.body?.specialty && VALID_CATEGORIES.includes(req.body.specialty)) {
    tech.specialty = req.body.specialty;
  }
  if (typeof req.body?.phone === 'string' && req.body.phone.trim()) {
    tech.phone = cleanText(req.body.phone, 30);
  }
  if (typeof req.body?.password === 'string' && req.body.password.length >= 6) {
    const { salt, hash } = hashPassword(req.body.password);
    let existingUser = db.users.find(
      (u) => u.id === tech.userId || u.email.toLowerCase() === tech.email.toLowerCase(),
    );
    if (existingUser) {
      existingUser.passwordHash = hash;
      existingUser.passwordSalt = salt;
      tech.userId = existingUser.id;
    } else {
      const created: StoredUser = {
        id: `techusr-${crypto.randomUUID()}`,
        name: tech.name,
        email: tech.email,
        passwordHash: hash,
        passwordSalt: salt,
        role: 'technician',
        phone: tech.phone,
        specialty: tech.specialty,
        avatarUrl: tech.avatarUrl || AVATAR_TECH,
        createdAt: new Date().toISOString(),
      };
      db.users.push(created);
      tech.userId = created.id;
    }
  }

  saveDatabase();
  const hasAccount = db.users.some(
    (u) => u.role === 'technician' && (u.id === tech.userId || u.email.toLowerCase() === tech.email.toLowerCase()),
  );
  res.json({ technician: { ...tech, hasAccount } });
});

app.delete('/api/technicians/:id', requireAuth, requireRole(['admin']), (req, res) => {
  const idx = db.technicians.findIndex((t) => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Technician not found.' });
    return;
  }
  const [removed] = db.technicians.splice(idx, 1);
  if (removed.userId) {
    db.users = db.users.filter((u) => u.id !== removed.userId);
  }
  for (const c of db.complaints) {
    if (c.assignedTechnicianId === removed.id) {
      c.assignedTechnicianId = undefined;
      c.assignedTechnicianName = undefined;
      if (c.status === 'Assigned') {
        c.status = 'Approved';
      }
    }
  }
  saveDatabase();
  res.json({ ok: true });
});

// Maintenance Reports CSV export (admin only)
app.get('/api/reports/csv', requireAuth, requireRole(['admin']), (req, res) => {
  const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
  const categoryFilter = typeof req.query.category === 'string' ? req.query.category : '';

  let list = [...db.complaints];
  if (statusFilter && statusFilter !== 'All') {
    list = list.filter((c) => c.status === statusFilter);
  }
  if (categoryFilter && categoryFilter !== 'All') {
    list = list.filter((c) => c.category === categoryFilter);
  }

  const headers = [
    'Complaint ID',
    'Student Name',
    'Student Email',
    'Category',
    'Title',
    'Building',
    'Location',
    'Priority',
    'Status',
    'Assigned Technician',
    'Submitted Date',
    'Last Updated',
  ];

  const rows = list.map((c) =>
    [
      c.code,
      c.studentName,
      c.studentEmail,
      c.category,
      c.title,
      c.building,
      c.location,
      c.priority,
      c.status,
      c.assignedTechnicianName || 'Unassigned',
      c.createdAt,
      c.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="fix-campus-maintenance-report.csv"');
  res.send(csv);
});

// Notifications
app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  const items = db.notifications
    .filter((n) => (user.role === 'admin' ? n.recipientKey === 'all_admins' || n.recipientKey === user.id : n.recipientKey === user.id))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 40);
  res.json({ notifications: items });
});

app.post('/api/notifications/mark-read', requireAuth, (req: AuthedRequest, res) => {
  const user = req.authUser!;
  for (const n of db.notifications) {
    const matches =
      user.role === 'admin'
        ? n.recipientKey === 'all_admins' || n.recipientKey === user.id
        : n.recipientKey === user.id;
    if (matches) n.read = true;
  }
  saveDatabase();
  res.json({ ok: true });
});

// Serve Vite in dev or static dist in production
async function startServer(): Promise<void> {
  const PORT = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FIX CAMPUS server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FIX CAMPUS server:', err);
  process.exit(1);
});

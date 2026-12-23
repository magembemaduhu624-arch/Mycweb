export type UserRole = 'student' | 'admin' | 'technician';

export type ComplaintCategory =
  | 'Electricity'
  | 'Water Supply'
  | 'Furniture'
  | 'Classroom Maintenance'
  | 'Washrooms'
  | 'Internet and Networking'
  | 'Building Maintenance'
  | 'Other Problems';

export type ComplaintStatus =
  | 'Pending'
  | 'Approved'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TechnicianAvailability = 'Available' | 'Busy' | 'Off Duty';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string;
  department?: string;
  phone?: string;
  specialty?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface StudentRecord {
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

export interface TechnicianRecord {
  id: string;
  userId?: string;
  name: string;
  email: string;
  specialty: ComplaintCategory;
  phone: string;
  availability: TechnicianAvailability;
  avatarUrl?: string;
  hasAccount: boolean;
  assignedCount: number;
  inProgressCount: number;
  resolvedCount: number;
  createdAt: string;
}

export interface ComplaintRecord {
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

export interface MaintenanceUpdateRecord {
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

export interface AssignmentRecord {
  id: string;
  complaintId: string;
  technicianId: string;
  technicianName: string;
  assignedBy: string;
  assignedAt: string;
  notes?: string;
}

export interface NotificationRecord {
  id: string;
  recipientKey: string;
  title: string;
  message: string;
  complaintId?: string;
  read: boolean;
  createdAt: string;
}

export interface DashboardStats {
  total: number;
  pending: number;
  approved: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  resolutionRate: number;
  totalStudents: number;
  totalTechnicians: number;
  byCategory: { category: ComplaintCategory; count: number; resolved: number }[];
  byBuilding: { building: string; total: number; resolved: number }[];
}

export interface PublicStats {
  totalComplaints: number;
  resolvedComplaints: number;
  resolutionRate: number;
  activeTechnicians: number;
  buildingsCovered: number;
  categoriesCount: number;
}

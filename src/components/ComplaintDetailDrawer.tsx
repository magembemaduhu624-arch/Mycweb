import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Building2,
  Calendar,
  MapPin,
  MessageSquarePlus,
  Trash2,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  ComplaintRecord,
  ComplaintStatus,
  MaintenanceUpdateRecord,
  TechnicianRecord,
} from '../types';
import { COMPLAINT_STATUSES, formatDateTime } from '../lib/constants';
import { apiRequest } from '../lib/api';
import {
  CategoryIcon,
  PriorityLabel,
  SafeImage,
  StatusLabel,
  getCategoryTileClasses,
} from './ui';

interface ComplaintDetailDrawerProps {
  complaintId: string | null;
  user: AuthUser;
  technicians: TechnicianRecord[];
  onClose: () => void;
  onUpdated: () => void;
}

export function ComplaintDetailDrawer({
  complaintId,
  user,
  technicians,
  onClose,
  onUpdated,
}: ComplaintDetailDrawerProps) {
  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [updates, setUpdates] = useState<MaintenanceUpdateRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Status update form
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus>('Pending');
  const [statusNote, setStatusNote] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  // Assign technician form
  const [selectedTechId, setSelectedTechId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [savingAssign, setSavingAssign] = useState(false);

  // Standalone note
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Inline delete confirm
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!complaintId) {
      setComplaint(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError('');
    setActionMsg('');
    setConfirmDelete(false);

    apiRequest<{
      complaint: ComplaintRecord;
      updates: MaintenanceUpdateRecord[];
    }>(`/api/complaints/${complaintId}`)
      .then((res) => {
        if (!active) return;
        setComplaint(res.complaint);
        setUpdates(res.updates);
        setSelectedStatus(
          user.role === 'technician' && res.complaint.status === 'Assigned'
            ? 'In Progress'
            : res.complaint.status,
        );
        setSelectedTechId(res.complaint.assignedTechnicianId || technicians[0]?.id || '');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load complaint details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [complaintId, technicians, user.role]);

  if (!complaintId) return null;

  async function refreshDetail() {
    if (!complaintId) return;
    const res = await apiRequest<{
      complaint: ComplaintRecord;
      updates: MaintenanceUpdateRecord[];
    }>(`/api/complaints/${complaintId}`);
    setComplaint(res.complaint);
    setUpdates(res.updates);
    setSelectedStatus(res.complaint.status);
    onUpdated();
  }

  async function handleStatusUpdate(e: FormEvent) {
    e.preventDefault();
    if (!complaint) return;
    setSavingStatus(true);
    setError('');
    setActionMsg('');
    try {
      await apiRequest(`/api/complaints/${complaint.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: selectedStatus, note: statusNote }),
      });
      setStatusNote('');
      setActionMsg(`Status updated to ${selectedStatus}.`);
      await refreshDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleAssign(e: FormEvent) {
    e.preventDefault();
    if (!complaint || !selectedTechId) return;
    setSavingAssign(true);
    setError('');
    setActionMsg('');
    try {
      await apiRequest(`/api/complaints/${complaint.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({ technicianId: selectedTechId, notes: assignNotes }),
      });
      setAssignNotes('');
      setActionMsg('Technician assigned successfully.');
      await refreshDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign technician.');
    } finally {
      setSavingAssign(false);
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!complaint || !newNote.trim()) return;
    setSavingNote(true);
    setError('');
    setActionMsg('');
    try {
      await apiRequest(`/api/complaints/${complaint.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ note: newNote }),
      });
      setNewNote('');
      setActionMsg('Maintenance note added.');
      await refreshDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note.');
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDelete() {
    if (!complaint) return;
    setDeleting(true);
    setError('');
    try {
      await apiRequest(`/api/complaints/${complaint.id}`, { method: 'DELETE' });
      onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete complaint.');
      setDeleting(false);
    }
  }

  const allowedStatuses: ComplaintStatus[] =
    user.role === 'technician' ? ['In Progress', 'Resolved'] : COMPLAINT_STATUSES;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B2545]/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Complaint details"
    >
      <div
        className="flex h-full w-full max-w-[580px] flex-col bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-[#1D75E5]">
              {complaint?.code || 'Loading report...'}
            </p>
            <h2 className="truncate font-display text-lg font-bold text-[#0B2545]">
              {complaint?.title || 'Complaint Details'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="space-y-4">
              <div className="h-6 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-24 w-full animate-pulse rounded-lg bg-slate-100" />
              <div className="h-40 w-full animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : complaint ? (
            <div className="space-y-6">
              {error && (
                <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}
              {actionMsg && (
                <p className="rounded-lg bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  {actionMsg}
                </p>
              )}

              {/* Status & Category Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${getCategoryTileClasses(complaint.category)}`}
                  >
                    <CategoryIcon category={complaint.category} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[#0B2545]">{complaint.category}</p>
                    <PriorityLabel priority={complaint.priority} />
                  </div>
                </div>
                <StatusLabel status={complaint.status} />
              </div>

              {/* Description */}
              <div>
                <h3 className="text-xs font-semibold text-slate-500">Problem Description</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {complaint.description}
                </p>
              </div>

              {/* Meta Details */}
              <div className="grid grid-cols-1 gap-3 border-y border-slate-100 py-4 text-xs sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-slate-500">Building</p>
                    <p className="font-semibold text-[#0B2545]">{complaint.building}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-slate-500">Specific Location</p>
                    <p className="font-semibold text-[#0B2545]">{complaint.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-slate-500">Reported By</p>
                    <p className="font-semibold text-[#0B2545]">{complaint.studentName}</p>
                    <p className="text-slate-500">{complaint.studentEmail}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-slate-500">Submitted</p>
                    <p className="font-semibold text-[#0B2545] tabular-nums">
                      {formatDateTime(complaint.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 sm:col-span-2">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-slate-500">Assigned Technician</p>
                    <p className="font-semibold text-[#0B2545]">
                      {complaint.assignedTechnicianName || 'Not yet assigned'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Attachment Image */}
              {complaint.imageUrl && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Photo Attachment</h3>
                  <div className="mt-2 overflow-hidden rounded-xl border border-slate-200">
                    <SafeImage
                      src={complaint.imageUrl}
                      alt={`Evidence photo for ${complaint.title}`}
                      className="max-h-72 w-full object-cover"
                      fallbackTitle="Image attachment unavailable"
                    />
                  </div>
                </div>
              )}

              {/* Admin: Assign Technician */}
              {user.role === 'admin' && technicians.length > 0 && (
                <form
                  onSubmit={handleAssign}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                >
                  <h3 className="font-display text-sm font-bold text-[#0B2545]">
                    Assign Technician
                  </h3>
                  <div className="mt-3 space-y-3">
                    <select
                      aria-label="Select technician"
                      value={selectedTechId}
                      onChange={(e) => setSelectedTechId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    >
                      {technicians.map((tech) => (
                        <option key={tech.id} value={tech.id}>
                          {tech.name} — {tech.specialty} ({tech.availability})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      placeholder="Optional dispatch instructions for the technician..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    />
                    <button
                      type="submit"
                      disabled={savingAssign}
                      className="rounded-lg bg-[#1D75E5] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A3D8F] disabled:opacity-60 cursor-pointer"
                    >
                      {savingAssign ? 'Assigning...' : 'Assign & Notify'}
                    </button>
                  </div>
                </form>
              )}

              {/* Admin & Technician: Update Status */}
              {(user.role === 'admin' || user.role === 'technician') && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
                >
                  <h3 className="font-display text-sm font-bold text-[#0B2545]">
                    {user.role === 'technician' ? 'Update Task Progress' : 'Update Complaint Status'}
                  </h3>
                  <div className="mt-3 space-y-3">
                    <select
                      aria-label="Select new status"
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value as ComplaintStatus)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545] focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    >
                      {allowedStatuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <textarea
                      rows={2}
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder={
                        user.role === 'technician'
                          ? 'Describe work performed, parts replaced, or current blocker...'
                          : 'Add a short note explaining this status update...'
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                    />
                    <button
                      type="submit"
                      disabled={savingStatus}
                      className="rounded-lg bg-[#0A3D8F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#083273] disabled:opacity-60 cursor-pointer"
                    >
                      {savingStatus ? 'Saving...' : 'Save Status Update'}
                    </button>
                  </div>
                </form>
              )}

              {/* Add Maintenance Note */}
              <form onSubmit={handleAddNote}>
                <label
                  htmlFor="maintenance-note-input"
                  className="text-xs font-semibold text-slate-500"
                >
                  Add Follow-Up Note
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="maintenance-note-input"
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Write a note for the activity timeline..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-[#1D75E5] focus:outline-none focus:ring-2 focus:ring-[#1D75E5]/20"
                  />
                  <button
                    type="submit"
                    disabled={savingNote || newNote.trim().length < 3}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:border-[#0A3D8F] hover:text-[#0A3D8F] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Post
                  </button>
                </div>
              </form>

              {/* Maintenance Updates Timeline */}
              <div>
                <h3 className="text-xs font-semibold text-slate-500">Maintenance History</h3>
                {updates.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">No updates recorded yet.</p>
                ) : (
                  <ol className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                    {updates.map((upd) => (
                      <li key={upd.id} className="border-b border-slate-100 pb-3 last:border-b-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0B2545]">
                            {upd.authorName}
                            <span className="ml-1.5 font-normal text-slate-500 capitalize">
                              · {upd.authorRole}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {formatDateTime(upd.createdAt)}
                          </span>
                        </div>
                        {upd.newStatus && (
                          <div className="mt-1.5">
                            <StatusLabel status={upd.newStatus} />
                          </div>
                        )}
                        <p className="mt-1.5 text-sm text-slate-700">{upd.note}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-600">{error || 'Select a complaint to inspect.'}</p>
          )}
        </div>

        {/* Admin Delete Footer */}
        {user.role === 'admin' && complaint && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
            {!confirmDelete ? (
              <>
                <span className="text-xs text-slate-500">
                  Remove duplicate or inappropriate report
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Report
                </button>
              </>
            ) : (
              <>
                <span className="text-xs font-semibold text-red-700">
                  Confirm permanent deletion?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

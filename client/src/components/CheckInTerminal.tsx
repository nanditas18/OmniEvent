import React, { useState } from 'react';
import { User } from '../types';
import { Search, UserCheck, UserX, QrCode, Sparkles, Filter, CheckCircle2, UserPlus, X, ShieldCheck, Copy, Check, Trash2, Download, AlertTriangle, Loader2, Users, Pencil, Save } from 'lucide-react';
import { api } from '../services/api';
import { UniqueQRCodeSVG } from '../utils/qrGenerator';

interface CheckInTerminalProps {
  attendees: User[];
  selectedEventId: string;
  onToggleCheckIn: (attendeeId: string, currentStatus: boolean) => void;
  onAttendeeRegistered: () => void;
  onAttendeeDeleted: () => void;
  loading: boolean;
}

interface TeamMemberInput {
  name: string;
  email: string;
  skillInput: string;
  skills: string[];
}

export const CheckInTerminal: React.FC<CheckInTerminalProps> = ({
  attendees,
  selectedEventId,
  onToggleCheckIn,
  onAttendeeRegistered,
  onAttendeeDeleted,
  loading,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [skillFilter, setSkillFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CHECKED_IN' | 'PENDING'>('ALL');

  // Modals & Active Edit State
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [activeBadgeAttendee, setActiveBadgeAttendee] = useState<User | null>(null);
  const [deletingAttendee, setDeletingAttendee] = useState<User | null>(null);
  const [editingAttendee, setEditingAttendee] = useState<User | null>(null);

  // Edit Attendee Form state
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editSkillInput, setEditSkillInput] = useState('');
  const [editSkillsList, setEditSkillsList] = useState<string[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [bulkImporting, setBulkImporting] = useState(false);

  // Registration Mode: Solo vs Team
  const [registrationMode, setRegistrationMode] = useState<'SOLO' | 'TEAM'>('SOLO');

  // Solo Attendee Form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [newSkillsList, setNewSkillsList] = useState<string[]>(['React', 'Node.js']);

  // Team Registration Form state
  const [teamName, setTeamName] = useState('');
  const [teamSize, setTeamSize] = useState<number>(3);
  const [teamMembers, setTeamMembers] = useState<TeamMemberInput[]>([
    { name: '', email: '', skillInput: '', skills: ['Frontend', 'UI/UX'] },
    { name: '', email: '', skillInput: '', skills: ['Backend', 'Node.js'] },
    { name: '', email: '', skillInput: '', skills: ['AI/ML', 'Python'] },
  ]);

  const [registering, setRegistering] = useState(false);

  // QR Scanner Verification input
  const [manualScanInput, setManualScanInput] = useState('');
  const [scanResultMsg, setScanResultMsg] = useState<{ text: string; success: boolean } | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Extract all unique skills across attendees
  const allSkills = Array.from(
    new Set(
      attendees.flatMap((a) => {
        try {
          return JSON.parse(a.skills || '[]');
        } catch {
          return [];
        }
      })
    )
  );

  const filteredAttendees = attendees.filter((a) => {
    const matchesSearch =
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.skills.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'CHECKED_IN' && a.checkedIn) ||
      (statusFilter === 'PENDING' && !a.checkedIn);

    const parsedSkills: string[] = (() => {
      try {
        return JSON.parse(a.skills || '[]');
      } catch {
        return [];
      }
    })();

    const matchesSkill = skillFilter === 'ALL' || parsedSkills.includes(skillFilter);

    return matchesSearch && matchesStatus && matchesSkill;
  });

  const handleAddSoloSkillTag = () => {
    if (newSkillInput.trim() && !newSkillsList.includes(newSkillInput.trim())) {
      setNewSkillsList([...newSkillsList, newSkillInput.trim()]);
      setNewSkillInput('');
    }
  };

  const handleRemoveSoloSkillTag = (skillToRemove: string) => {
    setNewSkillsList(newSkillsList.filter((s) => s !== skillToRemove));
  };

  // Adjust team size array length dynamically
  const handleTeamSizeChange = (newSize: number) => {
    setTeamSize(newSize);
    const updated = [...teamMembers];
    if (newSize > updated.length) {
      for (let i = updated.length; i < newSize; i++) {
        updated.push({
          name: '',
          email: '',
          skillInput: '',
          skills: i % 2 === 0 ? ['React', 'TypeScript'] : ['Python', 'FastAPI'],
        });
      }
    } else {
      updated.splice(newSize);
    }
    setTeamMembers(updated);
  };

  const handleUpdateTeamMember = (index: number, field: keyof TeamMemberInput, val: any) => {
    const updated = [...teamMembers];
    updated[index] = { ...updated[index], [field]: val };
    setTeamMembers(updated);
  };

  const handleAddMemberSkillTag = (index: number) => {
    const mem = teamMembers[index];
    if (mem.skillInput.trim() && !mem.skills.includes(mem.skillInput.trim())) {
      const updated = [...teamMembers];
      updated[index].skills = [...updated[index].skills, mem.skillInput.trim()];
      updated[index].skillInput = '';
      setTeamMembers(updated);
    }
  };

  const handleRemoveMemberSkillTag = (memberIndex: number, skillToRemove: string) => {
    const updated = [...teamMembers];
    updated[memberIndex].skills = updated[memberIndex].skills.filter((s) => s !== skillToRemove);
    setTeamMembers(updated);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegistering(true);

    try {
      if (registrationMode === 'SOLO') {
        if (!newName.trim() || !newEmail.trim()) return;
        await api.registerAttendee({
          name: newName.trim(),
          email: newEmail.trim(),
          skills: newSkillsList,
          eventId: selectedEventId,
        });

        setNewName('');
        setNewEmail('');
        setNewSkillsList(['React', 'Node.js']);
      } else {
        // Team mode submit
        if (!teamName.trim()) {
          alert('Please enter a Team Name.');
          setRegistering(false);
          return;
        }

        const validMembers = teamMembers.filter((m) => m.name.trim() && m.email.trim());
        if (validMembers.length === 0) {
          alert('Please enter details for at least one team member.');
          setRegistering(false);
          return;
        }

        await api.registerTeam({
          teamName: teamName.trim(),
          members: validMembers.map((m) => ({
            name: m.name.trim(),
            email: m.email.trim(),
            skills: m.skills,
          })),
          eventId: selectedEventId,
        });

        setTeamName('');
        setTeamSize(3);
        setTeamMembers([
          { name: '', email: '', skillInput: '', skills: ['Frontend', 'UI/UX'] },
          { name: '', email: '', skillInput: '', skills: ['Backend', 'Node.js'] },
          { name: '', email: '', skillInput: '', skills: ['AI/ML', 'Python'] },
        ]);
      }

      setIsRegisterModalOpen(false);
      onAttendeeRegistered();
    } catch (err: any) {
      alert(err.message || 'Failed to complete registration.');
    } finally {
      setRegistering(false);
    }
  };

  const handleVerifyQrCode = (idToVerify: string) => {
    const target = attendees.find(
      (a) => a.id.toLowerCase() === idToVerify.trim().toLowerCase() || a.email.toLowerCase() === idToVerify.trim().toLowerCase()
    );

    if (target) {
      if (!target.checkedIn) {
        onToggleCheckIn(target.id, false);
        setScanResultMsg({ text: `VERIFIED & CHECKED IN: ${target.name} (${target.email})`, success: true });
      } else {
        setScanResultMsg({ text: `ALREADY CHECKED IN: ${target.name}`, success: true });
      }
    } else {
      setScanResultMsg({ text: `INVALID QR BADGE ID: "${idToVerify}" not found in roster`, success: false });
    }

    setManualScanInput('');
  };

  const handleBulkImportSample = async () => {
    if (!selectedEventId) return;
    setBulkImporting(true);
    try {
      await api.bulkSeedAttendees(selectedEventId);
      onAttendeeRegistered();
    } catch (err: any) {
      alert(err.message || 'Failed to bulk import sample attendees.');
    } finally {
      setBulkImporting(false);
    }
  };

  const confirmDeleteAttendee = async () => {
    if (!deletingAttendee) return;
    setIsDeleting(true);
    try {
      await api.deleteAttendee(deletingAttendee.id);
      setDeletingAttendee(null);
      onAttendeeDeleted();
    } catch (err: any) {
      alert(err.message || 'Failed to delete participant.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenEditModal = (attendee: User) => {
    setEditingAttendee(attendee);
    setEditName(attendee.name);
    setEditEmail(attendee.email);
    const parsedSkills: string[] = (() => {
      try {
        return JSON.parse(attendee.skills || '[]');
      } catch {
        return [];
      }
    })();
    setEditSkillsList(parsedSkills);
    setEditSkillInput('');
  };

  const handleAddEditSkillTag = () => {
    if (editSkillInput.trim() && !editSkillsList.includes(editSkillInput.trim())) {
      setEditSkillsList([...editSkillsList, editSkillInput.trim()]);
      setEditSkillInput('');
    }
  };

  const handleRemoveEditSkillTag = (skillToRemove: string) => {
    setEditSkillsList(editSkillsList.filter((s) => s !== skillToRemove));
  };

  const handleSaveEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAttendee || !editName.trim() || !editEmail.trim()) return;

    setIsSavingEdit(true);
    try {
      await api.updateAttendee(editingAttendee.id, {
        name: editName.trim(),
        email: editEmail.trim(),
        skills: editSkillsList,
      });

      setEditingAttendee(null);
      onAttendeeRegistered();
    } catch (err: any) {
      alert(err.message || 'Failed to update participant details.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="warm-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif-heading text-3xl font-bold text-burgundy">
              Registration & Attendee Check-In
            </h2>
            <p className="text-xs text-rose-clay mt-1">
              End-to-end event pass registration, QR badge generation, and instant verification
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleBulkImportSample}
              disabled={bulkImporting || !selectedEventId}
              className="px-3.5 py-2.5 bg-creme-dark hover:bg-dusty text-burgundy font-semibold text-xs rounded-xl shadow-warm-sm flex items-center gap-1.5 transition-all border border-rose-border"
              title="Generate 10 test attendees on demand for quick testing"
            >
              {bulkImporting ? (
                <Loader2 className="w-4 h-4 animate-spin text-burgundy" />
              ) : (
                <Download className="w-4 h-4 text-burgundy" />
              )}
              <span>Bulk Import Sample (10)</span>
            </button>

            <button
              onClick={() => setIsRegisterModalOpen(true)}
              className="px-4 py-2.5 bg-dusty text-burgundy font-semibold text-xs rounded-xl shadow-warm-sm hover:bg-dusty-dark flex items-center gap-2 transition-all border border-rose-border"
            >
              <UserPlus className="w-4 h-4 text-burgundy" />
              <span>Register Attendee / Team</span>
            </button>

            <button
              onClick={() => setIsQrModalOpen(true)}
              className="px-5 py-2.5 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center gap-2 transition-all"
            >
              <QrCode className="w-4 h-4 text-dusty" />
              <span>Verify QR Badge Pass</span>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-rose-clay absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, QR Badge ID, or skill..."
              className="w-full bg-canvas border border-rose-border rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-burgundy focus:outline-none focus:border-burgundy focus:ring-1 focus:ring-burgundy"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-1 bg-canvas border border-rose-border rounded-xl px-2 py-1">
            <Filter className="w-3.5 h-3.5 text-rose-clay ml-1" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full bg-transparent text-xs font-medium text-burgundy focus:outline-none cursor-pointer"
            >
              <option value="ALL">Status: All ({attendees.length})</option>
              <option value="CHECKED_IN">
                Checked-In ({attendees.filter((a) => a.checkedIn).length})
              </option>
              <option value="PENDING">
                Pending ({attendees.filter((a) => !a.checkedIn).length})
              </option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-1 bg-canvas border border-rose-border rounded-xl px-2 py-1">
            <Sparkles className="w-3.5 h-3.5 text-rose-clay ml-1" />
            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="w-full bg-transparent text-xs font-medium text-burgundy focus:outline-none cursor-pointer"
            >
              <option value="ALL">Filter Skill: All Skills</option>
              {allSkills.map((sk) => (
                <option key={sk} value={sk}>
                  {sk}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Attendees Table */}
      <div className="warm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-creme-dark/60 border-b border-rose-border text-burgundy uppercase font-semibold tracking-wider">
                <th className="py-3.5 px-4">Attendee & Pass ID</th>
                <th className="py-3.5 px-4">Skills</th>
                <th className="py-3.5 px-4">Team Status</th>
                <th className="py-3.5 px-4">Verification Status</th>
                <th className="py-3.5 px-4 text-right">Badge & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rose-border/50 font-medium">
              {filteredAttendees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-rose-clay">
                    No attendees found matching criteria.
                  </td>
                </tr>
              ) : (
                filteredAttendees.map((attendee) => {
                  const skillsList: string[] = (() => {
                    try {
                      return JSON.parse(attendee.skills || '[]');
                    } catch {
                      return [];
                    }
                  })();

                  return (
                    <tr
                      key={attendee.id}
                      className="hover:bg-canvas/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-dusty text-burgundy font-bold flex items-center justify-center text-xs border border-dusty-dark">
                            {attendee.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-burgundy text-sm">
                              {attendee.name}
                            </div>
                            <div className="text-[11px] text-rose-clay font-mono flex items-center gap-2">
                              <span>{attendee.email}</span>
                              <span className="text-[9px] bg-creme px-1.5 py-0.2 rounded border border-rose-border font-mono">
                                ID: {attendee.id.slice(0, 8)}...
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {skillsList.map((sk) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-dusty-soft text-burgundy border border-rose-border"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {attendee.team ? (
                          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-burgundy/10 text-burgundy border border-burgundy/20 inline-block">
                            {attendee.team.name}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-canvas text-rose-clay border border-rose-border italic">
                            Seeking Team (Solo)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              attendee.checkedIn
                                ? 'bg-emerald-500'
                                : 'bg-rose-clay/40'
                            }`}
                          />
                          <span
                            className={`text-xs font-semibold ${
                              attendee.checkedIn
                                ? 'text-emerald-800'
                                : 'text-rose-clay'
                            }`}
                          >
                            {attendee.checkedIn ? 'Verified & Checked-In' : 'Pending Verification'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setActiveBadgeAttendee(attendee)}
                            className="px-2.5 py-1.5 bg-canvas hover:bg-dusty-soft border border-rose-border text-burgundy rounded-xl text-xs font-semibold flex items-center gap-1 transition-all"
                            title="View & Generate QR Badge Pass"
                          >
                            <QrCode className="w-3.5 h-3.5 text-burgundy" />
                            <span>Pass Badge</span>
                          </button>

                          <button
                            onClick={() =>
                              onToggleCheckIn(attendee.id, attendee.checkedIn)
                            }
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                              attendee.checkedIn
                                ? 'bg-rose-100 text-rose-800 hover:bg-rose-200 border border-rose-300'
                                : 'bg-emerald-600 text-canvas hover:bg-emerald-700 shadow-warm-sm'
                            }`}
                          >
                            {attendee.checkedIn ? (
                              <>
                                <UserX className="w-3.5 h-3.5" />
                                <span>Check Out</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Check In</span>
                              </>
                            )}
                          </button>

                          {/* Edit Participant Button */}
                          <button
                            onClick={() => handleOpenEditModal(attendee)}
                            className="p-1.5 text-burgundy/80 hover:text-burgundy hover:bg-dusty-soft rounded-lg transition-colors border border-transparent hover:border-rose-border"
                            title="Edit Participant details"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {/* Delete Participant Button */}
                          <button
                            onClick={() => setDeletingAttendee(attendee)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200"
                            title="Delete Participant permanently"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. Register Attendee / Team Registration Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm animate-fade-in max-h-screen overflow-y-auto">
          <div className="bg-creme-light border border-rose-border rounded-2xl p-6 max-w-xl w-full shadow-warm-lg relative my-8">
            <button
              onClick={() => setIsRegisterModalOpen(false)}
              className="absolute top-4 right-4 text-rose-clay hover:text-burgundy"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-dusty rounded-xl text-burgundy">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
                  Event Registration
                </h3>
                <p className="text-xs text-rose-clay">
                  Register individually or with an existing team
                </p>
              </div>
            </div>

            {/* Mode Selector Toggle */}
            <div className="grid grid-cols-2 gap-2 mb-5 p-1 bg-canvas border border-rose-border rounded-xl">
              <button
                type="button"
                onClick={() => setRegistrationMode('SOLO')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  registrationMode === 'SOLO'
                    ? 'bg-burgundy text-canvas shadow-warm-sm'
                    : 'text-rose-clay hover:text-burgundy'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Alone (Use AI Matchmaker)</span>
              </button>

              <button
                type="button"
                onClick={() => setRegistrationMode('TEAM')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  registrationMode === 'TEAM'
                    ? 'bg-burgundy text-canvas shadow-warm-sm'
                    : 'text-rose-clay hover:text-burgundy'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Register with a Team</span>
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              {registrationMode === 'SOLO' ? (
                /* SOLO FORM */
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs text-burgundy focus:outline-none focus:border-burgundy"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="alex.morgan@example.com"
                      className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs text-burgundy font-mono focus:outline-none focus:border-burgundy"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                      Skills & Role Tags
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={newSkillInput}
                        onChange={(e) => setNewSkillInput(e.target.value)}
                        placeholder="Add skill (e.g. PyTorch, Figma)..."
                        className="flex-grow bg-canvas border border-rose-border rounded-xl px-3 py-1.5 text-xs text-burgundy focus:outline-none focus:border-burgundy"
                      />
                      <button
                        type="button"
                        onClick={handleAddSoloSkillTag}
                        className="px-3 py-1.5 bg-dusty text-burgundy font-semibold text-xs rounded-xl border border-dusty-dark"
                      >
                        Add Tag
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {newSkillsList.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-dusty text-burgundy border border-rose-border flex items-center gap-1"
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() => handleRemoveSoloSkillTag(sk)}
                            className="hover:text-rose-600 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* TEAM FORM */
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                      Team / Project Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="e.g. Apex Cybernetics"
                      className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs font-semibold text-burgundy focus:outline-none focus:border-burgundy"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                      Number of Members in Team
                    </label>
                    <div className="flex gap-2">
                      {[2, 3, 4].map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => handleTeamSizeChange(size)}
                          className={`flex-1 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                            teamSize === size
                              ? 'bg-burgundy text-canvas border-burgundy'
                              : 'bg-canvas text-rose-clay border-rose-border'
                          }`}
                        >
                          {size} Members
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Team Members Inputs */}
                  <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                    {teamMembers.map((member, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-canvas border border-rose-border rounded-xl space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-burgundy flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-rose-clay" />
                            Member {idx + 1} {idx === 0 ? '(Team Leader)' : ''}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            value={member.name}
                            onChange={(e) => handleUpdateTeamMember(idx, 'name', e.target.value)}
                            placeholder={`Member ${idx + 1} Name *`}
                            className="bg-creme-light border border-rose-border rounded-lg px-2.5 py-1.5 text-xs text-burgundy focus:outline-none focus:border-burgundy"
                          />
                          <input
                            type="email"
                            required
                            value={member.email}
                            onChange={(e) => handleUpdateTeamMember(idx, 'email', e.target.value)}
                            placeholder={`Member ${idx + 1} Email *`}
                            className="bg-creme-light border border-rose-border rounded-lg px-2.5 py-1.5 text-xs font-mono text-burgundy focus:outline-none focus:border-burgundy"
                          />
                        </div>

                        <div className="flex gap-1.5 items-center">
                          <input
                            type="text"
                            value={member.skillInput}
                            onChange={(e) => handleUpdateTeamMember(idx, 'skillInput', e.target.value)}
                            placeholder="Add skill tag..."
                            className="flex-grow bg-creme-light border border-rose-border rounded-lg px-2.5 py-1 text-[11px] text-burgundy focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddMemberSkillTag(idx)}
                            className="px-2 py-1 bg-dusty text-burgundy font-semibold text-[11px] rounded-lg border border-dusty-dark"
                          >
                            + Tag
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {member.skills.map((sk) => (
                            <span
                              key={sk}
                              className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-dusty-soft text-burgundy border border-rose-border flex items-center gap-1"
                            >
                              {sk}
                              <button
                                type="button"
                                onClick={() => handleRemoveMemberSkillTag(idx, sk)}
                                className="hover:text-rose-600 font-bold"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={registering}
                className="w-full py-3 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center justify-center gap-2 transition-all mt-4"
              >
                {registering ? (
                  <Loader2 className="w-4 h-4 animate-spin text-dusty" />
                ) : (
                  <UserCheck className="w-4 h-4 text-dusty" />
                )}
                <span>
                  {registrationMode === 'SOLO'
                    ? 'Register & Issue Digital Pass'
                    : `Register Team "${teamName || 'SQUAD'}" & All Members`}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. QR Badge Verification Modal */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm">
          <div className="bg-creme-light border border-rose-border rounded-2xl p-6 max-w-md w-full shadow-warm-lg relative">
            <button
              onClick={() => {
                setIsQrModalOpen(false);
                setScanResultMsg(null);
              }}
              className="absolute top-4 right-4 text-rose-clay hover:text-burgundy"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-burgundy text-dusty rounded-xl">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
                  QR Badge Pass Verification
                </h3>
                <p className="text-xs text-rose-clay">
                  Scan badge hardware or enter QR Pass ID string
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                  Scan or Enter Attendee QR Pass ID / Email
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualScanInput}
                    onChange={(e) => setManualScanInput(e.target.value)}
                    placeholder="Enter ID string or email..."
                    className="flex-grow bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs font-mono text-burgundy focus:outline-none focus:border-burgundy"
                  />
                  <button
                    onClick={() => handleVerifyQrCode(manualScanInput)}
                    className="px-4 py-2 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm"
                  >
                    Verify
                  </button>
                </div>
              </div>

              {scanResultMsg && (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                    scanResultMsg.success
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-rose-50 border-rose-300 text-rose-900'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5 flex-shrink-0" />
                  <span>{scanResultMsg.text}</span>
                </div>
              )}

              <div className="border-t border-rose-border pt-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-clay block mb-2">
                  Quick Scan Pending Attendees:
                </span>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {attendees
                    .filter((a) => !a.checkedIn)
                    .map((pending) => (
                      <button
                        key={pending.id}
                        onClick={() => handleVerifyQrCode(pending.id)}
                        className="w-full text-left p-2.5 rounded-xl bg-canvas border border-rose-border hover:border-burgundy hover:bg-dusty-soft flex items-center justify-between text-xs transition-all"
                      >
                        <div>
                          <div className="font-semibold text-burgundy">{pending.name}</div>
                          <div className="text-[10px] font-mono text-rose-clay">{pending.id}</div>
                        </div>
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Verify Pass
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Attendee QR Badge Pass Card Generator Modal (REAL UNIQUE QR CODE) */}
      {activeBadgeAttendee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-creme-light border border-rose-border rounded-2xl p-6 max-w-sm w-full shadow-warm-lg relative text-center">
            <button
              onClick={() => setActiveBadgeAttendee(null)}
              className="absolute top-4 right-4 text-rose-clay hover:text-burgundy"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Digital Badge Layout */}
            <div className="bg-canvas border-2 border-burgundy rounded-2xl p-6 shadow-warm relative overflow-hidden flex flex-col items-center">
              <div className="absolute -right-8 -top-8 w-24 h-24 bg-dusty rounded-full opacity-40 blur-xl pointer-events-none" />

              <div className="text-[10px] font-mono font-bold tracking-widest text-rose-clay uppercase mb-1">
                Official Event Pass Badge
              </div>
              <h3 className="font-serif-heading text-2xl font-bold text-burgundy mb-3">
                OmniEvent 2026
              </h3>

              {/* REAL UNIQUE QR CODE SVG */}
              <div className="my-2 p-3 bg-white rounded-xl inline-block shadow-sm">
                <UniqueQRCodeSVG
                  value={`${activeBadgeAttendee.id}:${activeBadgeAttendee.email}`}
                  size={150}
                  fgColor="#5C1D24"
                />
              </div>

              <div className="font-bold text-lg text-burgundy mt-2">
                {activeBadgeAttendee.name}
              </div>
              <div className="text-xs text-rose-clay font-mono mb-2">
                {activeBadgeAttendee.email}
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-dusty text-burgundy border border-dusty-dark">
                <span>Pass ID: {activeBadgeAttendee.id.slice(0, 12)}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(activeBadgeAttendee.id);
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 2000);
                  }}
                  className="hover:text-burgundy-hover"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="mt-3 text-[11px] font-semibold text-emerald-800 bg-emerald-50 py-1 px-2.5 rounded-lg border border-emerald-200 w-full">
                {activeBadgeAttendee.checkedIn ? '✓ VERIFIED PASS & CHECKED-IN' : '● PENDING VERIFICATION'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. Delete Participant Confirmation Modal */}
      {deletingAttendee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-creme-light border border-rose-border rounded-2xl p-6 max-w-sm w-full shadow-warm-lg relative">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-3 bg-rose-100 text-rose-800 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
                  Remove Participant
                </h3>
                <p className="text-xs text-rose-clay">
                  Confirm permanent deletion of attendee record
                </p>
              </div>
            </div>

            <p className="text-xs text-burgundy leading-relaxed mb-4 bg-canvas p-3 rounded-xl border border-rose-border">
              Are you sure you want to permanently delete <strong>{deletingAttendee.name}</strong> ({deletingAttendee.email})? This action cannot be undone and will update capacity metrics.
            </p>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeletingAttendee(null)}
                className="px-4 py-2 text-xs font-semibold text-rose-clay hover:text-burgundy"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteAttendee}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center gap-1.5 transition-all"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Delete Participant</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 5. Edit Participant Modal */}
      {editingAttendee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-creme-light border border-rose-border rounded-2xl p-6 max-w-md w-full shadow-warm-lg relative">
            <button
              onClick={() => setEditingAttendee(null)}
              className="absolute top-4 right-4 text-rose-clay hover:text-burgundy"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-dusty rounded-xl text-burgundy">
                <Pencil className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif-heading text-2xl font-bold text-burgundy">
                  Edit Participant Data
                </h3>
                <p className="text-xs text-rose-clay">
                  Update name, email, or skill tags for <strong>{editingAttendee.name}</strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs text-burgundy focus:outline-none focus:border-burgundy"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs text-burgundy font-mono focus:outline-none focus:border-burgundy"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                  Skill & Role Tags
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={editSkillInput}
                    onChange={(e) => setEditSkillInput(e.target.value)}
                    placeholder="Add skill tag..."
                    className="flex-grow bg-canvas border border-rose-border rounded-xl px-3 py-1.5 text-xs text-burgundy focus:outline-none focus:border-burgundy"
                  />
                  <button
                    type="button"
                    onClick={handleAddEditSkillTag}
                    className="px-3 py-1.5 bg-dusty text-burgundy font-semibold text-xs rounded-xl border border-dusty-dark"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1">
                  {editSkillsList.map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-dusty text-burgundy border border-rose-border flex items-center gap-1"
                    >
                      {sk}
                      <button
                        type="button"
                        onClick={() => handleRemoveEditSkillTag(sk)}
                        className="hover:text-rose-600 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-rose-border">
                <button
                  type="button"
                  onClick={() => setEditingAttendee(null)}
                  className="px-4 py-2 text-xs font-semibold text-rose-clay hover:text-burgundy"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center gap-1.5 transition-all"
                >
                  {isSavingEdit ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 text-dusty" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

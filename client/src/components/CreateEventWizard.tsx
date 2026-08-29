import React, { useState } from 'react';
import { Calendar, MapPin, Sparkles, PlusCircle, Trophy, ArrowRight, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { Event } from '../types';

interface CreateEventWizardProps {
  onEventCreated: (newEvent: Event) => void;
  onCancel?: () => void;
  canCancel?: boolean;
}

export const CreateEventWizard: React.FC<CreateEventWizardProps> = ({
  onEventCreated,
  onCancel,
  canCancel = false,
}) => {
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [location, setLocation] = useState('');
  const [rubricNotes, setRubricNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim()) return;

    setSubmitting(true);
    try {
      const created = await api.createEvent({
        name: eventName.trim(),
        date: eventDate.trim() || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        location: location.trim() || 'Main Grand Hall & Virtual',
      });
      onEventCreated(created);
    } catch (err: any) {
      alert(err.message || 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 animate-fade-in">
      <div className="warm-card p-8 border-dusty-dark relative overflow-hidden shadow-warm-lg">
        <div className="absolute -right-12 -top-12 w-36 h-36 bg-dusty rounded-full opacity-30 blur-2xl pointer-events-none" />

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-burgundy flex items-center justify-center text-canvas shadow-warm">
            <Sparkles className="w-6 h-6 text-dusty" />
          </div>
          <div>
            <h2 className="font-serif-heading text-3xl font-bold text-burgundy">
              Create Your Event
            </h2>
            <p className="text-xs text-rose-clay">
              Configure a blank-slate Smart Event instance for real-time tracking & Gemini AI operations
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
              Event Title / Name *
            </label>
            <input
              type="text"
              required
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g. National Hackathon 2026: AI Innovation"
              className="w-full bg-canvas border border-rose-border rounded-xl px-4 py-2.5 text-sm font-semibold text-burgundy focus:outline-none focus:border-burgundy focus:ring-1 focus:ring-burgundy"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                Event Date & Time
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  placeholder="e.g. Oct 14-16, 2026"
                  className="w-full bg-canvas border border-rose-border rounded-xl pl-10 pr-3 py-2 text-xs font-medium text-burgundy focus:outline-none focus:border-burgundy"
                />
                <Calendar className="w-4 h-4 text-rose-clay absolute left-3.5 top-2.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
                Venue Location
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Innovation Pavilion & Remote"
                  className="w-full bg-canvas border border-rose-border rounded-xl pl-10 pr-3 py-2 text-xs font-medium text-burgundy focus:outline-none focus:border-burgundy"
                />
                <MapPin className="w-4 h-4 text-rose-clay absolute left-3.5 top-2.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
              Judging Rubrics Summary
            </label>
            <div className="relative">
              <input
                type="text"
                value={rubricNotes}
                onChange={(e) => setRubricNotes(e.target.value)}
                className="w-full bg-canvas border border-rose-border rounded-xl pl-10 pr-3 py-2 text-xs font-mono text-burgundy focus:outline-none focus:border-burgundy"
              />
              <Trophy className="w-4 h-4 text-rose-clay absolute left-3.5 top-2.5" />
            </div>
          </div>

          <div className="p-4 bg-canvas border border-rose-border rounded-xl text-xs text-burgundy flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-burgundy flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block mb-0.5">Blank-Slate Context Initialization</span>
              <span>
                Submitting will set metrics to <strong>0 Registered</strong>, <strong>0 Checked-In</strong>, and <strong>0 Teams</strong> so you can manage your roster from a clean slate.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {canCancel && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 text-xs font-semibold text-rose-clay hover:text-burgundy"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || !eventName.trim()}
              className="px-6 py-3 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center gap-2 transition-all"
            >
              <PlusCircle className="w-4 h-4 text-dusty" />
              <span>Initialize Fresh Event & Open Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

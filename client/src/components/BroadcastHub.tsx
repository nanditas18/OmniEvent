import React, { useState } from 'react';
import { Announcement } from '../types';
import { Megaphone, Sparkles, Send, AlertTriangle, Clock, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { geminiService } from '../services/geminiService';

interface BroadcastHubProps {
  announcements: Announcement[];
  selectedEventId: string;
  onAnnouncementCreated: () => void;
}

export const BroadcastHub: React.FC<BroadcastHubProps> = ({
  announcements,
  selectedEventId,
  onAnnouncementCreated,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'NORMAL' | 'CRITICAL'>('NORMAL');
  const [publishing, setPublishing] = useState(false);
  const [polishing, setPolishing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handlePolishWithAI = async () => {
    if (!content.trim()) {
      alert('Please enter rough notes in the announcement body first!');
      return;
    }
    setPolishing(true);
    try {
      const res = await geminiService.polishAnnouncement(content, priority);
      setTitle(res.title);
      setContent(res.content);
    } catch (err: any) {
      alert(err.message || 'Failed to polish announcement.');
    } finally {
      setPolishing(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setPublishing(true);
    try {
      await api.createAnnouncement({
        title: title.trim(),
        content: content.trim(),
        priority,
        eventId: selectedEventId,
      });

      setSuccessMsg('Announcement broadcasted live to all connected client screens via WebSockets!');
      setTitle('');
      setContent('');
      onAnnouncementCreated();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to publish announcement.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Announcement Composer */}
      <div className="lg:col-span-5 warm-card p-6 border-dusty-dark">
        <div className="flex items-center gap-2 mb-4">
          <Megaphone className="w-6 h-6 text-burgundy" />
          <h2 className="font-serif-heading text-2xl font-bold text-burgundy">
            Broadcast Command Hub
          </h2>
        </div>

        {successMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
              Priority Banner Level
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPriority('NORMAL')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                  priority === 'NORMAL'
                    ? 'bg-dusty text-burgundy border-dusty-dark shadow-warm-sm'
                    : 'bg-canvas text-rose-clay border-rose-border'
                }`}
              >
                📢 Normal Update
              </button>
              <button
                type="button"
                onClick={() => setPriority('CRITICAL')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                  priority === 'CRITICAL'
                    ? 'bg-rose-600 text-canvas border-rose-700 shadow-warm-sm'
                    : 'bg-canvas text-rose-clay border-rose-border'
                }`}
              >
                🚨 Critical Alert
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
              Announcement Title / Headline
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline (or click Polish to auto-generate)"
              className="w-full bg-canvas border border-rose-border rounded-xl px-3 py-2 text-xs font-semibold text-burgundy focus:outline-none focus:border-burgundy"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider">
                Raw Organizer Notes / Message
              </label>
              <button
                type="button"
                onClick={handlePolishWithAI}
                disabled={polishing}
                className="text-xs text-burgundy hover:underline font-semibold flex items-center gap-1"
              >
                {polishing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-burgundy" />
                )}
                <span>Polish with Gemini AI</span>
              </button>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter rough event notes e.g., 'pizza is ready in main hall room 204 grab now'..."
              rows={4}
              className="w-full bg-canvas border border-rose-border rounded-xl p-3 text-xs text-burgundy focus:outline-none focus:border-burgundy resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={publishing}
            className="w-full py-3 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center justify-center gap-2 transition-all"
          >
            {publishing ? (
              <Loader2 className="w-4 h-4 animate-spin text-dusty" />
            ) : (
              <Send className="w-4 h-4 text-dusty" />
            )}
            <span>Broadcast Live Announcement via WebSocket</span>
          </button>
        </form>
      </div>

      {/* Live Announcement Stream */}
      <div className="lg:col-span-7 warm-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif-heading text-2xl font-bold text-burgundy">
            Live Feed Stream ({announcements.length})
          </h2>
          <span className="text-xs font-mono font-medium text-rose-clay">
            Socket.io Sync Active
          </span>
        </div>

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {announcements.length === 0 ? (
            <p className="text-xs text-rose-clay italic py-8 text-center">
              No broadcasts published yet.
            </p>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann.id}
                className={`p-4 rounded-xl border transition-all ${
                  ann.priority === 'CRITICAL'
                    ? 'bg-rose-50 border-rose-300 shadow-warm-sm'
                    : 'bg-canvas border-rose-border'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    {ann.priority === 'CRITICAL' ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-600 text-canvas flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Critical
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-dusty text-burgundy border border-dusty-dark">
                        Normal
                      </span>
                    )}
                    <h3 className="font-serif-heading text-lg font-bold text-burgundy">
                      {ann.title}
                    </h3>
                  </div>

                  <div className="text-[10px] font-mono text-rose-clay flex items-center gap-1 flex-shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(ann.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <p className="text-xs text-burgundy leading-relaxed">
                  {ann.content}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

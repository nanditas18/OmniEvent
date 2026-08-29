import React from 'react';
import { Event } from '../types';
import { Sparkles, Radio, Calendar, ChevronDown, Key } from 'lucide-react';
import { getStoredApiKey } from '../services/geminiService';

interface HeaderProps {
  events: Event[];
  selectedEventId: string;
  onSelectEvent: (id: string) => void;
  isWsConnected: boolean;
  onOpenApiKeyModal: () => void;
  onCreateEventClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  events,
  selectedEventId,
  onSelectEvent,
  isWsConnected,
  onOpenApiKeyModal,
  onCreateEventClick,
}) => {
  const currentEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const hasApiKey = Boolean(getStoredApiKey());

  return (
    <header className="bg-creme border-b border-rose-border sticky top-0 z-40 shadow-warm-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Brand & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-burgundy flex items-center justify-center text-canvas shadow-warm">
            <Sparkles className="w-5 h-5 text-dusty" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif-heading text-3xl font-bold tracking-tight text-burgundy">
                OmniEvent
              </h1>
              <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-dusty text-burgundy border border-rose-border">
                Blank-Slate Operating System
              </span>
            </div>
            <p className="text-xs text-rose-clay font-medium">
              Real-time Smart Event Dashboard & AI Operations
            </p>
          </div>
        </div>

        {/* Controls: Event Switcher, Wizard Trigger & Indicators */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Create Event Button */}
          <button
            onClick={onCreateEventClick}
            className="px-3 py-1.5 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm-sm flex items-center gap-1.5 transition-all"
          >
            <Calendar className="w-3.5 h-3.5 text-dusty" />
            <span>+ Create Event</span>
          </button>

          {/* Event Switcher Dropdown */}
          {events.length > 0 && (
            <div className="relative">
              <div className="flex items-center gap-2 bg-canvas border border-rose-border rounded-xl px-3 py-1.5 shadow-warm-inner">
                <select
                  value={selectedEventId}
                  onChange={(e) => onSelectEvent(e.target.value)}
                  className="bg-transparent text-xs font-bold text-burgundy focus:outline-none cursor-pointer pr-6 appearance-none"
                >
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-rose-clay absolute right-2.5 pointer-events-none" />
              </div>
            </div>
          )}

          {/* WebSocket Status Indicator */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-medium ${
            isWsConnected
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              isWsConnected ? 'bg-emerald-500 animate-soft-pulse' : 'bg-rose-500'
            }`} />
            <Radio className="w-3.5 h-3.5" />
            <span>{isWsConnected ? 'SYNC LIVE' : 'DISCONNECTED'}</span>
          </div>

          {/* Gemini AI Key Modal Button */}
          <button
            onClick={onOpenApiKeyModal}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all shadow-warm-sm ${
              hasApiKey
                ? 'bg-dusty-soft text-burgundy border-dusty-dark hover:bg-dusty'
                : 'bg-burgundy text-canvas border-burgundy hover:bg-burgundy-hover'
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>{hasApiKey ? 'AI Key Active' : 'Set Gemini Key'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

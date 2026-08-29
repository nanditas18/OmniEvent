import React, { useState } from 'react';
import { Key, CheckCircle, AlertCircle, X, Sparkles, Loader2, Play } from 'lucide-react';
import { getStoredApiKey, setStoredApiKey } from '../services/geminiService';
import { GoogleGenAI } from '@google/genai';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onKeySaved: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onKeySaved }) => {
  const [apiKey, setApiKeyInput] = useState(getStoredApiKey());
  const [status, setStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testResult, setTestResult] = useState('');

  if (!isOpen) return null;

  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      setStatus('error');
      setTestResult('Please enter an API key before testing.');
      return;
    }

    setStatus('testing');
    setTestResult('');

    try {
      const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: 'Respond with "API Key Verified Successfully!"',
      });

      const text = response.text?.trim() || 'API Key Verified!';
      setStatus('success');
      setTestResult(text);
      setStoredApiKey(apiKey.trim());
      onKeySaved();
    } catch (err: any) {
      setStatus('error');
      setTestResult(err.message || 'Failed to verify API key with Gemini 2.5 Flash.');
    }
  };

  const handleSave = () => {
    if (!apiKey.trim()) {
      handleClear();
      return;
    }
    setStoredApiKey(apiKey.trim());
    setStatus('success');
    setTestResult('Gemini API Key saved for active browser session.');
    onKeySaved();
    setTimeout(() => {
      onClose();
      setStatus('idle');
      setTestResult('');
    }, 1000);
  };

  const handleClear = () => {
    setStoredApiKey('');
    setApiKeyInput('');
    setStatus('idle');
    setTestResult('');
    onKeySaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-burgundy/40 backdrop-blur-sm animate-fade-in">
      <div className="bg-creme-light border border-rose-border rounded-2xl shadow-warm-lg max-w-md w-full p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-rose-clay hover:text-burgundy transition-colors p-1 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-dusty rounded-xl text-burgundy">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-serif-heading text-2xl text-burgundy font-bold">
              Gemini AI Configuration
            </h3>
            <p className="text-xs text-rose-clay">
              Configure your Google Gemini SDK API Key
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-burgundy uppercase tracking-wider mb-1">
              Gemini API Key
            </label>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full bg-canvas border border-rose-border rounded-xl pl-4 pr-10 py-2.5 text-xs text-burgundy font-mono focus:outline-none focus:border-burgundy focus:ring-1 focus:ring-burgundy"
              />
              <Key className="w-4 h-4 absolute right-3 top-3 text-rose-clay" />
            </div>
            <p className="text-[11px] text-rose-clay mt-1.5 leading-relaxed">
              Your API key is used directly with <code className="font-mono bg-dusty/50 px-1 py-0.5 rounded text-burgundy">@google/genai</code> SDK (model: <code className="font-mono bg-dusty/50 px-1 py-0.5 rounded text-burgundy">gemini-2.5-flash</code>) and saved locally.
            </p>
          </div>

          {/* Test API Key Button */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleTestKey}
              disabled={status === 'testing' || !apiKey.trim()}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                status === 'testing'
                  ? 'bg-creme text-rose-clay border-rose-border'
                  : 'bg-canvas text-burgundy border-rose-border hover:border-burgundy hover:bg-dusty-soft'
              }`}
            >
              {status === 'testing' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy" />
              ) : (
                <Play className="w-3.5 h-3.5 text-burgundy" />
              )}
              <span>Test Connection</span>
            </button>
          </div>

          {status === 'success' && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs flex items-start gap-2 shadow-warm-sm">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="break-all font-mono text-[11px]">{testResult}</div>
            </div>
          )}

          {status === 'error' && (
            <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 rounded-xl text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div className="break-all font-mono text-[11px]">{testResult}</div>
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-rose-border/60">
            <button
              onClick={handleClear}
              className="text-xs font-medium text-rose-clay hover:text-rose-600 transition-colors"
            >
              Clear Key
            </button>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-rose-clay hover:text-burgundy transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-5 py-2 bg-burgundy hover:bg-burgundy-hover text-canvas font-semibold text-xs rounded-xl shadow-warm flex items-center gap-2 transition-all"
              >
                <CheckCircle className="w-4 h-4 text-dusty" />
                <span>Save Key</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

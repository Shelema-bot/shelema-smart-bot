import React, { useState, useEffect } from 'react';
import api from '../services/api';
import {
  Sparkles,
  Send,
  Copy,
  Check,
  GraduationCap,
  Radio,
  RefreshCw,
  Bot,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Languages,
} from 'lucide-react';

const AiAssistantHub = ({ health, onSendToChannel }) => {
  const [mode, setMode] = useState('draft'); // 'draft' | 'tutor'
  const [language, setLanguage] = useState('en');
  const [tone, setTone] = useState('professional');
  const [contentType, setContentType] = useState('announcement');
  const [prompt, setPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [modelUsed, setModelUsed] = useState('');
  const [sourcesUsed, setSourcesUsed] = useState([]);
  const [isGrounded, setIsGrounded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);

  // Tutor grounding selectors
  const [universities, setUniversities] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedUniversityId, setSelectedUniversityId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    Promise.all([
      api.get('/education/universities').catch(() => ({ data: { universities: [] } })),
      api.get('/education/courses').catch(() => ({ data: { courses: [] } })),
    ]).then(([uRes, cRes]) => {
      setUniversities(uRes.data?.universities || uRes.data?.data || []);
      setCourses(cRes.data?.courses || cRes.data?.data || []);
    });
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) {
      showToast('Please enter a prompt or topic.', 'error');
      return;
    }

    setGenerating(true);
    setSourcesUsed([]);
    setIsGrounded(false);

    try {
      if (mode === 'draft') {
        const res = await api.post('/admin/ai/draft', {
          prompt: prompt.trim(),
          tone,
          contentType,
          language,
        });
        setOutput(res.data?.draft || '');
        setModelUsed(res.data?.modelUsed || 'gemini-3.5-flash');
      } else {
        const res = await api.post('/education/tutor/chat', {
          query: prompt.trim(),
          universityId: selectedUniversityId || undefined,
          courseId: selectedCourseId || undefined,
          language,
        });
        setOutput(res.data?.answer || '');
        setSourcesUsed(res.data?.sourcesUsed || []);
        setIsGrounded(Boolean(res.data?.isGrounded));
        setModelUsed('Gemini Grounded Tutor');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'AI generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    showToast('Copied AI output to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const geminiReady = health?.modules?.aiAssistant?.geminiConfigured;

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-xl flex items-center gap-3 ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-700 text-rose-200'
              : 'bg-emerald-950/95 border-emerald-700 text-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          )}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-semibold bg-violet-500/20 text-violet-300 border border-violet-500/30 rounded-md">
              Module 5
            </span>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-7 h-7 text-violet-400" />
              AI Assistant Hub & Multilingual Studio
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Draft Telegram announcements in English, Afaan Oromo, and Amharic, or test the grounded CS Education Tutor.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <Bot className={`w-4 h-4 ${geminiReady ? 'text-emerald-400' : 'text-amber-400'}`} />
          <span className="text-slate-300 font-medium">
            {geminiReady ? 'Gemini API Connected' : 'Gemini Standby'}
          </span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-900/40 p-2 rounded-xl border border-slate-800 w-fit">
        <button
          onClick={() => setMode('draft')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
            mode === 'draft'
              ? 'bg-violet-600 text-white shadow-md shadow-violet-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Multilingual Content Drafter
        </button>
        <button
          onClick={() => setMode('tutor')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
            mode === 'tutor'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Grounded CS Tutor Playground
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Prompt Configuration */}
        <form
          onSubmit={handleGenerate}
          className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5 mb-1">
                <Languages className="w-3.5 h-3.5 text-violet-400" />
                Target Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                <option value="en">🇬🇧 English</option>
                <option value="om">🌳 Afaan Oromo</option>
                <option value="am">🇪🇹 Amharic (አማርኛ)</option>
              </select>
            </div>

            {mode === 'draft' ? (
              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1">Content Type</label>
                <select
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-500"
                >
                  <option value="announcement">📢 Channel Announcement</option>
                  <option value="study_tip">🎓 CS Study Tip</option>
                  <option value="event_invite">📅 Event / Exam Reminder</option>
                  <option value="football_update">⚽ Matchday Preview</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="text-xs font-medium text-slate-400 block mb-1">University Context</label>
                <select
                  value={selectedUniversityId}
                  onChange={(e) => setSelectedUniversityId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">All Universities (General CS)</option>
                  {universities.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.shortCode} — {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {mode === 'draft' ? (
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">Tone</label>
              <div className="flex flex-wrap gap-2">
                {['professional', 'friendly', 'academic', 'urgent'].map((tVal) => (
                  <button
                    key={tVal}
                    type="button"
                    onClick={() => setTone(tVal)}
                    className={`px-3 py-1.5 rounded-lg text-xs capitalize font-medium border transition-all ${
                      tone === tVal
                        ? 'bg-violet-500/20 border-violet-500 text-violet-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {tVal}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1">
                Course Grounding (Optional)
              </label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">General Computer Science</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.courseCode} — {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-slate-400 block mb-1">
              {mode === 'draft' ? 'Topic or Announcement Brief' : 'Computer Science Question'}
            </label>
            <textarea
              rows={6}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === 'draft'
                  ? 'e.g., Announce that new Data Structures & Algorithms midterm past papers and lecture videos are now live in /materials...'
                  : 'e.g., Explain Dijkstra shortest path algorithm with time complexity and C++ pseudocode...'
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-violet-600/25 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {generating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Generating with Gemini...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{mode === 'draft' ? 'Generate Draft' : 'Ask Grounded Tutor'}</span>
              </>
            )}
          </button>
        </form>

        {/* Right: AI Output & Publishing Actions */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3 flex-1 flex flex-col">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-violet-400" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  AI Generated Output
                </span>
              </div>
              {modelUsed && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-violet-300">
                  {modelUsed}
                </span>
              )}
            </div>

            <div className="flex-1 min-h-[260px] bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 whitespace-pre-wrap overflow-y-auto leading-relaxed">
              {output || (
                <span className="text-slate-500 italic">
                  Generated content or tutor explanations will appear here for review before publishing.
                </span>
              )}
            </div>

            {mode === 'tutor' && output && (
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5 mb-1">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                  Provenance: {isGrounded ? 'Grounded in Verified Course Docs' : 'General CS Knowledge'}
                </div>
                {sourcesUsed.length > 0 && (
                  <ul className="list-disc list-inside text-slate-400 space-y-0.5">
                    {sourcesUsed.map((s, i) => (
                      <li key={i}>{s.title}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {output && (
            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>

              {onSendToChannel && (
                <button
                  type="button"
                  onClick={() => onSendToChannel(output)}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-sky-600/20"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Open in Channel Composer</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiAssistantHub;

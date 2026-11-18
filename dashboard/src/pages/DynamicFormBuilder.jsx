import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Edit3,
  Eye,
  Download,
  Copy,
  Check,
  MessageSquare,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  User,
  Calendar,
  Layers,
  Hash,
  ListPlus,
  Type,
  AlignLeft,
  X,
  Sparkles,
} from 'lucide-react';

const FIELD_TYPES = [
  { value: 'text', label: 'Short Text', icon: Type, desc: 'Single-line text answer' },
  { value: 'textarea', label: 'Paragraph / Long Text', icon: AlignLeft, desc: 'Multi-line detailed feedback' },
  { value: 'number', label: 'Number / Rating', icon: Hash, desc: 'Numeric values, scores, or ratings' },
  { value: 'select', label: 'Single Choice (Dropdown)', icon: ListPlus, desc: 'Pick one option from a list' },
  { value: 'radio', label: 'Radio Choice', icon: ListPlus, desc: 'Single-select choice buttons' },
  { value: 'checkbox', label: 'Multiple Choice', icon: ListPlus, desc: 'Select one or more items' },
];

const DynamicFormBuilder = () => {
  const { user, t } = useAuth();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all', 'active', 'inactive'

  // Form Editor Modal State
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingFormId, setEditingFormId] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formFields, setFormFields] = useState([]);
  const [savingForm, setSavingForm] = useState(false);
  const [newOptionInputs, setNewOptionInputs] = useState({});

  // Submissions Modal State
  const [isSubmissionsOpen, setIsSubmissionsOpen] = useState(false);
  const [submissionsForm, setSubmissionsForm] = useState(null);
  const [submissionsData, setSubmissionsData] = useState([]);
  const [submissionsFields, setSubmissionsFields] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [submissionSearch, setSubmissionSearch] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  // UI Toast / Feedback State
  const [copiedId, setCopiedId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const showToast = (message, type = 'success') => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Fetch all forms
  const fetchForms = async () => {
    try {
      setLoading(true);
      const res = await api.get('/forms');
      setForms(res.data.forms || []);
    } catch (err) {
      console.error('Failed to load dynamic forms:', err);
      showToast('Failed to load forms from server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  // Filter forms by tab and search query
  const filteredForms = useMemo(() => {
    return forms.filter((f) => {
      const matchesSearch =
        f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.description && f.description.toLowerCase().includes(searchTerm.toLowerCase()));
      if (filterTab === 'active') return matchesSearch && f.isActive;
      if (filterTab === 'inactive') return matchesSearch && !f.isActive;
      return matchesSearch;
    });
  }, [forms, searchTerm, filterTab]);

  // Aggregate Metrics
  const stats = useMemo(() => {
    const total = forms.length;
    const active = forms.filter((f) => f.isActive).length;
    const totalSubmissions = forms.reduce((acc, f) => acc + (f.submissionsCount || 0), 0);
    const avgQuestions =
      total > 0
        ? Math.round((forms.reduce((acc, f) => acc + (f.fields?.length || 0), 0) / total) * 10) / 10
        : 0;
    return { total, active, totalSubmissions, avgQuestions };
  }, [forms]);

  // Open Form Creator Modal
  const handleOpenCreateModal = () => {
    setEditingFormId(null);
    setFormTitle('');
    setFormDescription('');
    setFormIsActive(true);
    setFormFields([
      {
        name: 'full_name',
        label: 'Full Name',
        type: 'text',
        required: true,
        placeholder: 'Enter your full name',
        options: [],
      },
      {
        name: 'feedback',
        label: 'Your Feedback / Comment',
        type: 'textarea',
        required: true,
        placeholder: 'Type your feedback here...',
        options: [],
      },
    ]);
    setNewOptionInputs({});
    setIsEditorOpen(true);
  };

  // Open Form Editor Modal
  const handleOpenEditModal = (form) => {
    setEditingFormId(form._id);
    setFormTitle(form.title || '');
    setFormDescription(form.description || '');
    setFormIsActive(form.isActive !== false);
    setFormFields(
      (form.fields || []).map((f) => ({
        name: f.name || '',
        label: f.label || '',
        type: f.type || 'text',
        required: Boolean(f.required),
        placeholder: f.placeholder || '',
        options: Array.isArray(f.options) ? [...f.options] : [],
      }))
    );
    setNewOptionInputs({});
    setIsEditorOpen(true);
  };

  // Field manipulation helpers
  const handleAddField = () => {
    const nextIdx = formFields.length + 1;
    setFormFields([
      ...formFields,
      {
        name: `question_${nextIdx}`,
        label: `Question ${nextIdx}`,
        type: 'text',
        required: false,
        placeholder: 'Enter your response...',
        options: [],
      },
    ]);
  };

  const handleUpdateField = (index, updates) => {
    setFormFields((prev) =>
      prev.map((field, i) => (i === index ? { ...field, ...updates } : field))
    );
  };

  const handleRemoveField = (index) => {
    setFormFields((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveField = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= formFields.length) return;
    const reordered = [...formFields];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setFormFields(reordered);
  };

  const handleAddOption = (fieldIndex) => {
    const optVal = (newOptionInputs[fieldIndex] || '').trim();
    if (!optVal) return;
    const currentField = formFields[fieldIndex];
    const currentOptions = currentField.options || [];
    if (currentOptions.includes(optVal)) {
      showToast('Option already exists.', 'error');
      return;
    }
    handleUpdateField(fieldIndex, { options: [...currentOptions, optVal] });
    setNewOptionInputs((prev) => ({ ...prev, [fieldIndex]: '' }));
  };

  const handleRemoveOption = (fieldIndex, optIndex) => {
    const currentField = formFields[fieldIndex];
    const updatedOptions = currentField.options.filter((_, i) => i !== optIndex);
    handleUpdateField(fieldIndex, { options: updatedOptions });
  };

  // Save Form (Create or Update)
  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast('Form title is required.', 'error');
      return;
    }
    if (formFields.length === 0) {
      showToast('Please add at least one question to the form.', 'error');
      return;
    }

    setSavingForm(true);
    try {
      const payload = {
        title: formTitle.trim(),
        description: formDescription.trim(),
        isActive: formIsActive,
        fields: formFields.map((f, idx) => ({
          name: f.name.trim() || `field_${idx + 1}`,
          label: f.label.trim() || `Question ${idx + 1}`,
          type: f.type,
          required: Boolean(f.required),
          placeholder: f.placeholder.trim(),
          options: ['select', 'radio', 'checkbox'].includes(f.type) ? f.options || [] : [],
        })),
      };

      if (editingFormId) {
        const res = await api.put(`/forms/${editingFormId}`, payload);
        setForms((prev) => prev.map((f) => (f._id === editingFormId ? res.data.form : f)));
        showToast('Form updated successfully!');
      } else {
        const res = await api.post('/forms', payload);
        setForms((prev) => [res.data.form, ...prev]);
        showToast('Dynamic form published successfully!');
      }

      setIsEditorOpen(false);
    } catch (err) {
      console.error('Save form error:', err);
      showToast(err.response?.data?.message || 'Failed to save form.', 'error');
    } finally {
      setSavingForm(false);
    }
  };

  // Quick Toggle Active State
  const handleToggleActive = async (form) => {
    try {
      const newStatus = !form.isActive;
      const res = await api.patch(`/forms/${form._id}`, { isActive: newStatus });
      setForms((prev) =>
        prev.map((f) => (f._id === form._id ? { ...f, isActive: newStatus } : f))
      );
      showToast(`Form "${form.title}" is now ${newStatus ? 'ACTIVE' : 'INACTIVE'}.`);
    } catch (err) {
      console.error('Toggle error:', err);
      showToast('Failed to toggle form active status.', 'error');
    }
  };

  // Delete Form
  const handleDeleteForm = async (form) => {
    if (!window.confirm(`Are you sure you want to delete form "${form.title}" and all its submissions?`)) {
      return;
    }

    try {
      await api.delete(`/forms/${form._id}`);
      setForms((prev) => prev.filter((f) => f._id !== form._id));
      showToast(`Form "${form.title}" deleted.`);
    } catch (err) {
      console.error('Delete error:', err);
      showToast('Failed to delete form.', 'error');
    }
  };

  // Copy Telegram Command to Clipboard
  const handleCopyCommand = (formId) => {
    const cmd = `/form`;
    navigator.clipboard.writeText(cmd);
    setCopiedId(formId);
    showToast('Copied "/form" to clipboard! Subscribers can use this in Telegram.');
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Load Submissions Modal
  const handleOpenSubmissions = async (form) => {
    setSubmissionsForm(form);
    setSubmissionsLoading(true);
    setSubmissionSearch('');
    setSelectedSubmission(null);
    setIsSubmissionsOpen(true);

    try {
      const res = await api.get(`/forms/${form._id}/submissions`);
      setSubmissionsData(res.data.submissions || []);
      setSubmissionsFields(res.data.formFields || form.fields || []);
    } catch (err) {
      console.error('Load submissions error:', err);
      showToast('Failed to load submissions for this form.', 'error');
    } finally {
      setSubmissionsLoading(false);
    }
  };

  // Filter Submissions
  const filteredSubmissions = useMemo(() => {
    if (!submissionSearch.trim()) return submissionsData;
    const term = submissionSearch.toLowerCase();
    return submissionsData.filter((s) => {
      const nameMatch = (s.fullName || '').toLowerCase().includes(term);
      const userMatch = (s.telegramUsername || '').toLowerCase().includes(term);
      const idMatch = (s.telegramId || '').toLowerCase().includes(term);
      return nameMatch || userMatch || idMatch;
    });
  }, [submissionsData, submissionSearch]);

  // Export to CSV
  const handleExportCSV = async () => {
    if (!submissionsForm) return;

    try {
      // Attempt direct backend export
      const token = localStorage.getItem('shelema_bot_token');
      const response = await fetch(`/api/forms/${submissionsForm._id}/export-csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeName = submissionsForm.title.replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase();
        a.download = `${safeName}_submissions.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        showToast('CSV export downloaded successfully!');
        return;
      }
    } catch (e) {
      console.warn('Direct CSV download fallback to client-side generator');
    }

    // Client-side fallback CSV generator
    try {
      const fields = submissionsFields;
      const headers = ['Submission ID', 'Telegram ID', 'Username', 'Full Name', 'Submitted At'];
      fields.forEach((f) => headers.push(`"${(f.label || f.name).replace(/"/g, '""')}"`));

      const rows = [headers.join(',')];

      submissionsData.forEach((sub) => {
        const answers = sub.answers instanceof Map ? Object.fromEntries(sub.answers) : (sub.answers || {});
        const row = [
          `"${sub._id}"`,
          `"${sub.telegramId || ''}"`,
          `"${(sub.telegramUsername || '').replace(/"/g, '""')}"`,
          `"${(sub.fullName || '').replace(/"/g, '""')}"`,
          `"${new Date(sub.submittedAt || sub.createdAt).toLocaleString()}"`,
        ];
        fields.forEach((f) => {
          const val = answers[f.name] !== undefined ? String(answers[f.name]) : '';
          row.push(`"${val.replace(/"/g, '""')}"`);
        });
        rows.push(row.join(','));
      });

      const csvContent = '\uFEFF' + rows.join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${submissionsForm.title.replace(/[^a-zA-Z0-9_-]/g, '_')}_submissions.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('CSV exported from loaded responses!');
    } catch (err) {
      console.error('Export CSV error:', err);
      showToast('Failed to export CSV.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {feedback && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-xl flex items-center gap-3 animate-fade-in ${
            feedback.type === 'error'
              ? 'bg-rose-950/90 border-rose-700 text-rose-200'
              : 'bg-emerald-950/90 border-emerald-700 text-emerald-200'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-400" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          )}
          <span className="text-sm font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-semibold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-md">
              Module 4
            </span>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-7 h-7 text-indigo-400" />
              Dynamic Form Builder & Survey Center
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Build custom questionnaires and surveys with sequential Telegram bot delivery and live response capture.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchForms}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-all flex items-center gap-2 text-sm font-medium"
            title="Refresh forms"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Form</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-400">Total Forms</div>
            <div className="text-2xl font-bold text-white mt-1">{stats.total}</div>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20">
            <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-400">Active Forms</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{stats.active}</div>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-400">Total Submissions</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{stats.totalSubmissions}</div>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <MessageSquare className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-400">Avg Questions / Form</div>
            <div className="text-2xl font-bold text-purple-400 mt-1">{stats.avgQuestions}</div>
          </div>
          <div className="p-3 bg-purple-500/10 rounded-xl border border-purple-500/20">
            <Layers className="w-5 h-5 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/30 p-3 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search forms by title or topic..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setFilterTab('all')}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              filterTab === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All Forms ({forms.length})
          </button>
          <button
            onClick={() => setFilterTab('active')}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              filterTab === 'active'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Active ({forms.filter((f) => f.isActive).length})
          </button>
          <button
            onClick={() => setFilterTab('inactive')}
            className={`px-3 py-1.5 rounded-md font-medium transition-all ${
              filterTab === 'inactive'
                ? 'bg-slate-700 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Archived ({forms.filter((f) => !f.isActive).length})
          </button>
        </div>
      </div>

      {/* Forms Catalog Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
          <span className="text-sm">Loading dynamic forms catalog...</span>
        </div>
      ) : filteredForms.length === 0 ? (
        <div className="py-16 text-center bg-slate-900/20 border border-dashed border-slate-800 rounded-2xl p-8">
          <FileSpreadsheet className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No dynamic forms found</h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto mt-1 mb-5">
            {searchTerm
              ? `No forms match "${searchTerm}". Try resetting your search filters.`
              : 'Create your first dynamic survey or questionnaire to start collecting responses in Telegram.'}
          </p>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition-all shadow-lg shadow-indigo-600/30"
          >
            <Plus className="w-4 h-4" />
            Create First Form
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredForms.map((form) => (
            <div
              key={form._id}
              className="bg-slate-900/50 hover:bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 transition-all flex flex-col justify-between group shadow-sm"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-slate-100 text-base group-hover:text-indigo-400 transition-colors">
                        {form.title}
                      </h3>
                      {form.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                          <XCircle className="w-3 h-3" />
                          Archived
                        </span>
                      )}
                    </div>
                    {form.description && (
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {form.description}
                      </p>
                    )}
                  </div>

                  {/* Toggle Active Button */}
                  <button
                    onClick={() => handleToggleActive(form)}
                    className={`p-1.5 rounded-lg border text-xs font-medium transition-all ${
                      form.isActive
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                    title={form.isActive ? 'Deactivate form' : 'Activate form'}
                  >
                    {form.isActive ? 'Active' : 'Archived'}
                  </button>
                </div>

                {/* Badges / Metadata */}
                <div className="flex flex-wrap items-center gap-2 my-3 text-xs text-slate-400">
                  <span className="px-2 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{form.fields?.length || 0} Questions</span>
                  </span>

                  <span className="px-2 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 flex items-center gap-1.5 text-amber-300">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                    <span>{form.submissionsCount || 0} Responses</span>
                  </span>

                  <span className="px-2 py-1 rounded-md bg-slate-800/50 text-slate-500 flex items-center gap-1">
                    <User className="w-3 h-3" />
                    <span>{form.creatorName || 'Admin'}</span>
                  </span>

                  <span className="px-2 py-1 rounded-md bg-slate-800/50 text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(form.createdAt).toLocaleDateString()}</span>
                  </span>
                </div>

                {/* Field Questions Preview */}
                <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800/80 mb-4">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                    <span>Question Flow ({form.fields?.length || 0})</span>
                  </div>
                  <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                    {(form.fields || []).slice(0, 4).map((f, i) => (
                      <div key={i} className="text-xs text-slate-300 flex items-center justify-between">
                        <span className="truncate">
                          <span className="text-indigo-400 font-semibold">{i + 1}.</span> {f.label}
                        </span>
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0 ml-2">
                          {f.type}
                        </span>
                      </div>
                    ))}
                    {(form.fields?.length || 0) > 4 && (
                      <div className="text-[11px] text-slate-500 italic">
                        + {(form.fields?.length || 0) - 4} more questions...
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenSubmissions(form)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Responses ({form.submissionsCount || 0})</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopyCommand(form._id)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-all"
                    title="Copy /forms command"
                  >
                    {copiedId === form._id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    onClick={() => handleOpenEditModal(form)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-all"
                    title="Edit form"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteForm(form)}
                    className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-medium transition-all"
                    title="Delete form"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. Form Editor Modal (Create / Edit)                                      */}
      {/* ========================================================================= */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl animate-scale-up my-auto">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                  {editingFormId ? 'Edit Dynamic Form' : 'Create New Dynamic Form'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure form details, questions, answer types, and active submission status.
                </p>
              </div>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Form Metadata */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Form Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g., Campus CS Student Feedback 2026"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={(e) => setFormIsActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                  <div>
                    <div className="text-sm font-medium text-slate-200">
                      {formIsActive ? 'Active (Accepting Responses)' : 'Inactive / Closed'}
                    </div>
                    <div className="text-xs text-slate-500">
                      Subscribers can access active forms directly via /forms.
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Form Description / Purpose
                  </label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Briefly describe what this survey or questionnaire is collecting..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Questions Builder Section */}
              <div className="space-y-4 pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      Form Questions & Fields ({formFields.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Questions are asked sequentially in Telegram. Reorder with the arrows.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddField}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                {/* Questions List */}
                <div className="space-y-3">
                  {formFields.map((field, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-slate-300">
                            Question #{idx + 1}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveField(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveField(idx, 1)}
                            disabled={idx === formFields.length - 1}
                            className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveField(idx)}
                            className="p-1 rounded text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 ml-1"
                            title="Remove question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Question Inputs */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2 space-y-1">
                          <label className="text-[11px] font-medium text-slate-400">
                            Question Label / Prompt
                          </label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) =>
                              handleUpdateField(idx, {
                                label: e.target.value,
                                name:
                                  field.name === `question_${idx + 1}`
                                    ? e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 30)
                                    : field.name,
                              })
                            }
                            placeholder="e.g., Which department are you studying in?"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-slate-400">
                            Response Type
                          </label>
                          <select
                            value={field.type}
                            onChange={(e) => handleUpdateField(idx, { type: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                          >
                            {FIELD_TYPES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-slate-400">
                            Field Slug / Key
                          </label>
                          <input
                            type="text"
                            value={field.name}
                            onChange={(e) => handleUpdateField(idx, { name: e.target.value })}
                            placeholder="e.g., department"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 font-mono focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-slate-400">
                            Input Placeholder / Hint
                          </label>
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) => handleUpdateField(idx, { placeholder: e.target.value })}
                            placeholder="e.g., Computer Science"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="flex items-center gap-2 pt-5">
                          <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => handleUpdateField(idx, { required: e.target.checked })}
                              className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-0"
                            />
                            <span>Required Question</span>
                          </label>
                        </div>
                      </div>

                      {/* Options Manager for Select / Radio / Checkbox */}
                      {['select', 'radio', 'checkbox'].includes(field.type) && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-2">
                          <div className="text-[11px] font-medium text-slate-400 flex items-center justify-between">
                            <span>Pre-set Options (Buttons in Telegram):</span>
                            <span className="text-slate-500">{field.options?.length || 0} options added</span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {(field.options || []).map((opt, optIdx) => (
                              <span
                                key={optIdx}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs"
                              >
                                <span>{opt}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveOption(idx, optIdx)}
                                  className="text-indigo-400 hover:text-rose-400"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newOptionInputs[idx] || ''}
                              onChange={(e) =>
                                setNewOptionInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddOption(idx);
                                }
                              }}
                              placeholder="Type option name and press Add..."
                              className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 flex-1"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddOption(idx)}
                              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 rounded-lg border border-slate-700 font-medium transition-all"
                            >
                              Add Option
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Telegram Preview Simulation */}
              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Telegram Bot Live Subscriber Preview
                  </span>
                </div>

                <div className="bg-[#17212b] rounded-2xl p-4 border border-[#2b5278]/40 max-w-md mx-auto text-sm text-slate-100 shadow-xl font-sans">
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-700/50">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center text-xs font-bold text-white">
                      🤖
                    </div>
                    <div>
                      <div className="font-semibold text-xs text-white">Shelema Smart Bot</div>
                      <div className="text-[10px] text-cyan-400">bot</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="font-bold text-white text-sm">
                      📝 {formTitle || 'Dynamic Survey Title'}
                    </div>
                    <div className="text-xs text-slate-400">
                      ━━━━━━━━━━━━━━━━━━━━━━━━━
                    </div>
                    {formFields.length > 0 ? (
                      <div>
                        <div className="text-xs font-semibold text-indigo-300">
                          Question 1 of {formFields.length}:
                        </div>
                        <div className="text-sm font-medium text-white mt-1">
                          ❓ {formFields[0].label || 'Question Label'}{' '}
                          <span className="text-xs text-slate-400">
                            {formFields[0].required ? '*(Required)*' : '*(Optional)*'}
                          </span>
                        </div>
                        {formFields[0].placeholder && (
                          <div className="text-xs text-slate-400 italic mt-0.5">
                            💡 Hint: {formFields[0].placeholder}
                          </div>
                        )}
                        <div className="text-xs text-slate-400 mt-2">
                          {formFields[0].options && formFields[0].options.length > 0
                            ? '👇 Select an option below or type your response:'
                            : '✍️ Please type your answer below:'}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 italic">No questions added yet.</div>
                    )}

                    {/* Simulation Option Buttons */}
                    {formFields[0]?.options && formFields[0].options.length > 0 && (
                      <div className="grid grid-cols-2 gap-1.5 pt-2">
                        {formFields[0].options.map((opt, i) => (
                          <div
                            key={i}
                            className="bg-[#2b5278] hover:bg-[#34608c] text-white text-center py-1.5 px-2 rounded-lg text-xs font-medium cursor-pointer shadow-sm transition-colors"
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-2">
                      <div className="bg-[#242f3d] text-rose-300 text-center py-1.5 px-3 rounded-lg text-xs font-medium cursor-pointer">
                        ❌ Cancel Form
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 flex items-center justify-end gap-3 bg-slate-900/50">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-sm font-medium transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveForm}
                disabled={savingForm}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all disabled:opacity-50"
              >
                {savingForm ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{editingFormId ? 'Update Form' : 'Publish Form'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. Submissions & Response Inspector Modal                                 */}
      {/* ========================================================================= */}
      {isSubmissionsOpen && submissionsForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl animate-scale-up my-auto">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Submissions
                  </span>
                  <h2 className="text-lg font-bold text-white">{submissionsForm.title}</h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Viewing recorded subscriber responses. Export full dataset as CSV.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportCSV}
                  disabled={submissionsData.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>Export to CSV</span>
                </button>
                <button
                  onClick={() => setIsSubmissionsOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Submissions Filter & Search */}
            <div className="p-4 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between gap-4">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter by name, username, or ID..."
                  value={submissionSearch}
                  onChange={(e) => setSubmissionSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="text-xs text-slate-400">
                Total Responses: <span className="font-bold text-white">{filteredSubmissions.length}</span>
              </div>
            </div>

            {/* Submissions Body */}
            <div className="p-5 overflow-y-auto flex-1">
              {submissionsLoading ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
                  <RefreshCw className="w-7 h-7 animate-spin text-indigo-400" />
                  <span className="text-xs">Loading form responses...</span>
                </div>
              ) : filteredSubmissions.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <MessageSquare className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                  <div className="text-sm font-medium text-slate-400">No submissions recorded yet</div>
                  <div className="text-xs text-slate-500 mt-1">
                    When subscribers fill this form in Telegram, their answers will appear here in real time.
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                      <tr>
                        <th className="p-3">Subscriber</th>
                        <th className="p-3">Telegram ID</th>
                        <th className="p-3">Submitted At</th>
                        {submissionsFields.map((f, i) => (
                          <th key={i} className="p-3 min-w-[140px] truncate">
                            {f.label || f.name}
                          </th>
                        ))}
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredSubmissions.map((sub) => {
                        const answers =
                          sub.answers instanceof Map
                            ? Object.fromEntries(sub.answers)
                            : sub.answers || {};
                        return (
                          <tr key={sub._id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="p-3">
                              <div className="font-semibold text-white">{sub.fullName || 'Anonymous'}</div>
                              {sub.telegramUsername && (
                                <div className="text-[11px] text-indigo-400">@{sub.telegramUsername}</div>
                              )}
                            </td>
                            <td className="p-3 font-mono text-slate-400">{sub.telegramId}</td>
                            <td className="p-3 text-slate-400">
                              {new Date(sub.submittedAt || sub.createdAt).toLocaleString()}
                            </td>
                            {submissionsFields.map((f, i) => (
                              <td key={i} className="p-3 max-w-[200px] truncate text-slate-200">
                                {answers[f.name] !== undefined ? String(answers[f.name]) : '-'}
                              </td>
                            ))}
                            <td className="p-3 text-right">
                              <button
                                onClick={() => setSelectedSubmission(sub)}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium"
                              >
                                View Full
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Detailed Single Submission Drawer */}
            {selectedSubmission && (
              <div className="p-5 border-t border-slate-800 bg-slate-950/60 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <User className="w-4 h-4 text-indigo-400" />
                    Response from {selectedSubmission.fullName} ({selectedSubmission.telegramId})
                  </h4>
                  <button
                    onClick={() => setSelectedSubmission(null)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Close Detail
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {submissionsFields.map((f, i) => {
                    const answers =
                      selectedSubmission.answers instanceof Map
                        ? Object.fromEntries(selectedSubmission.answers)
                        : selectedSubmission.answers || {};
                    return (
                      <div key={i} className="bg-slate-900 border border-slate-800 rounded-lg p-3">
                        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                          {f.label || f.name}
                        </div>
                        <div className="text-sm font-medium text-white mt-1 break-words">
                          {answers[f.name] !== undefined ? String(answers[f.name]) : '(No response)'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DynamicFormBuilder;

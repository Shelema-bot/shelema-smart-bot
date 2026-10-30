import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  GraduationCap,
  BookOpen,
  FileText,
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
  ExternalLink,
  Download,
  Upload,
  Trophy,
  Code2,
  Send,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  Filter,
} from 'lucide-react';

const EducationCenter = () => {
  const { t, language } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState('universities');

  // Universities & Courses state
  const [universities, setUniversities] = useState([]);
  const [selectedUni, setSelectedUni] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [curriculumYear, setCurriculumYear] = useState('');
  const [curriculumSem, setCurriculumSem] = useState('');

  // Resources state
  const [resources, setResources] = useState([]);
  const [docFilter, setDocFilter] = useState('');
  const [selectedResUni, setSelectedResUni] = useState('');
  const [resYear, setResYear] = useState('');
  const [resSem, setResSem] = useState('');
  const [selectedResCourse, setSelectedResCourse] = useState('');
  const [formatFilter, setFormatFilter] = useState('');
  const [resSearch, setResSearch] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadDocType, setUploadDocType] = useState('lecture_notes');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadFileUrl, setUploadFileUrl] = useState('');
  const [uploadProvenance, setUploadProvenance] = useState('official_university');
  const [uploadSourceUrl, setUploadSourceUrl] = useState('');
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Assessments state
  const [assessments, setAssessments] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  // Projects state
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  // AI Tutor state
  const [tutorQuery, setTutorQuery] = useState('');
  const [tutorMessages, setTutorMessages] = useState([
    {
      role: 'assistant',
      content:
        '👋 Welcome! I am your AI Computer Science Tutor. Select a university and course, then ask any question about algorithms, code, database design, or exam prep.',
      sourcesUsed: [],
      isGrounded: false,
    },
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Fetch initial universities
  useEffect(() => {
    api
      .get('/education/universities')
      .then((res) => {
        const unis = res.data.universities || [];
        setUniversities(unis);
        if (unis.length > 0) {
          setSelectedUni(unis[0]);
        }
      })
      .catch((err) => console.error('Failed to load universities', err));
  }, []);

  // Fetch courses when selected university changes
  useEffect(() => {
    if (selectedUni) {
      setLoadingCourses(true);
      api
        .get(`/education/courses?universityId=${selectedUni._id}`)
        .then((res) => {
          const cList = res.data.courses || [];
          setCourses(cList);
          if (cList.length > 0) {
            setSelectedCourse(cList[0]);
          }
        })
        .catch((err) => console.error('Failed to load courses', err))
        .finally(() => setLoadingCourses(false));
    }
  }, [selectedUni]);

  // Fetch resources when filters or tab change
  const fetchResources = async () => {
    let url = '/education/resources?limit=50';
    if (selectedResCourse) {
      url += `&courseId=${selectedResCourse}`;
    } else if (selectedResUni) {
      url += `&universityId=${selectedResUni}`;
    } else if (selectedCourse) {
      url += `&courseId=${selectedCourse._id}`;
    }
    if (resYear) {
      url += `&academicYear=${resYear}`;
    }
    if (resSem) {
      url += `&semester=${resSem}`;
    }
    if (formatFilter) {
      url += `&fileFormat=${formatFilter}`;
    }
    if (docFilter) {
      url += `&documentType=${docFilter}`;
    }
    if (resSearch) {
      url += `&search=${encodeURIComponent(resSearch)}`;
    }

    try {
      const res = await api.get(url);
      setResources(res.data.resources || []);
    } catch (err) {
      console.error('Failed to fetch resources:', err);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'resources') {
      fetchResources();
    } else if (activeSubTab === 'assessments') {
      const url = selectedCourse
        ? `/education/assessments?courseId=${selectedCourse._id}`
        : '/education/assessments';
      api
        .get(url)
        .then((res) => setAssessments(res.data.assessments || []))
        .catch((err) => console.error(err));
    } else if (activeSubTab === 'projects') {
      api
        .get('/education/projects')
        .then((res) => {
          const projs = res.data.projects || [];
          setProjects(projs);
          if (projs.length > 0 && !selectedProject) {
            setSelectedProject(projs[0]);
          }
        })
        .catch((err) => console.error(err));
    }
  }, [
    activeSubTab,
    selectedCourse,
    selectedResUni,
    selectedResCourse,
    resYear,
    resSem,
    formatFilter,
    docFilter,
    resSearch,
  ]);

  // Handle Ask AI Tutor
  const handleAskTutor = async (e) => {
    e.preventDefault();
    if (!tutorQuery.trim() || tutorLoading) return;

    const userMsg = { role: 'user', content: tutorQuery.trim() };
    setTutorMessages((prev) => [...prev, userMsg]);
    const currentQuery = tutorQuery.trim();
    setTutorQuery('');
    setTutorLoading(true);

    try {
      const res = await api.post('/education/tutor/chat', {
        query: currentQuery,
        courseId: selectedCourse?._id,
        universityId: selectedUni?._id,
        language,
      });

      setTutorMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.answer,
          sourcesUsed: res.data.sourcesUsed || [],
          isGrounded: res.data.isGrounded,
        },
      ]);
    } catch (err) {
      setTutorMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ Failed to reach AI Tutor: ${err.message}`,
          sourcesUsed: [],
          isGrounded: false,
        },
      ]);
    } finally {
      setTutorLoading(false);
    }
  };

  // Handle Upload Document
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      setUploadError('Please provide a document title.');
      return;
    }
    const targetCourse = uploadCourseId || selectedCourse?._id;
    if (!targetCourse) {
      setUploadError('Please select a course for this document.');
      return;
    }

    setIsUploading(true);
    setUploadError('');

    try {
      const srcDoc = uploadSourceUrl.includes('onlineharamay')
        ? `Haramaya Online Telegram Community (${uploadSourceUrl})`
        : (uploadSourceUrl.includes('t.me') ? `Telegram Community (${uploadSourceUrl})` : uploadSourceUrl);

      if (uploadFile) {
        const formData = new FormData();
        formData.append('document', uploadFile);
        formData.append('title', uploadTitle);
        formData.append('description', uploadDescription);
        formData.append('courseId', targetCourse);
        formData.append('documentType', uploadDocType);
        formData.append('provenanceType', uploadProvenance);
        formData.append('sourceUrl', uploadSourceUrl);
        formData.append('sourceDocument', srcDoc);

        await api.post('/education/resources/upload', formData);
      } else if (uploadFileUrl) {
        await api.post('/education/resources/upload', {
          title: uploadTitle,
          description: uploadDescription,
          courseId: targetCourse,
          documentType: uploadDocType,
          provenanceType: uploadProvenance,
          fileUrl: uploadFileUrl,
          sourceUrl: uploadSourceUrl,
          sourceDocument: srcDoc,
        });
      } else {
        setUploadError('Please either choose a file (.pdf, .docx, .pptx, .txt) or enter a document URL.');
        setIsUploading(false);
        return;
      }

      // Success
      setShowUploadModal(false);
      setUploadTitle('');
      setUploadDescription('');
      setUploadFile(null);
      setUploadFileUrl('');
      setUploadSourceUrl('');

      // Refresh resources
      const refreshUrl = selectedCourse
        ? `/education/resources?courseId=${selectedCourse._id}`
        : '/education/resources';
      const res = await api.get(refreshUrl);
      setResources(res.data.resources || []);
    } catch (err) {
      setUploadError(err.response?.data?.message || err.message || 'Failed to upload document.');
    } finally {
      setIsUploading(false);
    }
  };

  // Start Assessment Practice
  const handleStartPractice = async (assessmentId) => {
    try {
      const res = await api.get(`/education/assessments/${assessmentId}/take`);
      setActiveQuiz(res.data);
      setQuizAnswers({});
      setQuizResult(null);
    } catch (err) {
      alert('Failed to load assessment questions.');
    }
  };

  // Submit Assessment Practice
  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    const formattedAnswers = Object.entries(quizAnswers).map(([qId, optId]) => ({
      questionId: qId,
      selectedOptionId: optId,
    }));

    try {
      const res = await api.post(`/education/assessments/${activeQuiz.assessment.id}/submit`, {
        answers: formattedAnswers,
        timeSpentSeconds: 60,
      });
      setQuizResult(res.data.result);
    } catch (err) {
      alert('Failed to submit assessment: ' + err.message);
    }
  };

  const filteredCurriculumCourses = courses.filter((c) => {
    if (curriculumYear && c.academicYear !== parseInt(curriculumYear, 10)) return false;
    if (curriculumSem && c.semester !== parseInt(curriculumSem, 10)) return false;
    return true;
  });

  const filteredResCourses = courses.filter((c) => {
    if (resYear && c.academicYear !== parseInt(resYear, 10)) return false;
    if (resSem && c.semester !== parseInt(resSem, 10)) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900/40 via-slate-900 to-indigo-900/40 border border-emerald-500/20 p-6">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium mb-3">
            <GraduationCap className="h-4 w-4" />
            Phase 2: Ethiopian University Computer Science Education Center
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">
            Computer Science Academic Hub
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Verified Ethiopian universities, harmonized 4-year curricula, official course documents,
            practice quizzes with protected answer keys, worked projects, and grounded AI tutoring.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
        {[
          { id: 'universities', name: '🏛️ Universities & Curricula' },
          { id: 'resources', name: '📖 Verified Documents' },
          { id: 'assessments', name: '📝 Exam Practice & Quizzes' },
          { id: 'projects', name: '💻 Worked Projects' },
          { id: 'tutor', name: '🤖 AI CS Tutor' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              activeSubTab === tab.id
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      {/* Tab 1: Universities & Courses */}
      {activeSubTab === 'universities' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Universities list */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-white text-sm flex items-center justify-between">
              <span>Verified Universities</span>
              <span className="text-[11px] font-mono text-emerald-400">{universities.length} Active</span>
            </h3>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {universities.map((uni) => (
                <button
                  key={uni._id}
                  onClick={() => setSelectedUni(uni)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selectedUni?._id === uni._id
                      ? 'bg-emerald-500/10 border-emerald-500/50 text-white'
                      : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs">{uni.name}</span>
                    <span className="text-[10px] font-mono bg-slate-800 px-1.5 py-0.5 rounded text-emerald-400">
                      {uni.shortCode}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                    <span>📍 {uni.location}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Courses for selected university */}
          <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  {selectedUni?.name} — Computer Science Curriculum
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ethiopian Harmonized Modular 4-Year Undergraduate Curriculum
                </p>
              </div>
              <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded-md border border-emerald-500/20">
                ✅ Verified Curriculum
              </span>
            </div>

            {/* Year & Semester Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Year:</span>
              {['', '1', '2', '3', '4'].map((yr) => (
                <button
                  key={yr}
                  onClick={() => setCurriculumYear(yr)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    curriculumYear === yr
                      ? 'bg-emerald-600 text-white font-bold shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {yr === '' ? 'All' : `Year ${yr}`}
                </button>
              ))}

              <span className="text-slate-700 mx-1">|</span>
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Semester:</span>
              {['', '1', '2'].map((sem) => (
                <button
                  key={sem}
                  onClick={() => setCurriculumSem(sem)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    curriculumSem === sem
                      ? 'bg-indigo-600 text-white font-bold shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {sem === '' ? 'All' : `Sem ${sem}`}
                </button>
              ))}
              <span className="text-[11px] font-mono text-slate-500 ml-auto">
                Showing {filteredCurriculumCourses.length} courses
              </span>
            </div>

            {loadingCourses ? (
              <div className="text-center py-12 text-slate-500 text-xs">Loading verified courses...</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredCurriculumCourses.map((course) => (
                  <div
                    key={course._id}
                    onClick={() => setSelectedCourse(course)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      selectedCourse?._id === course._id
                        ? 'bg-indigo-500/10 border-indigo-500/50 text-white'
                        : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-bold text-indigo-400">
                        {course.courseCode}
                      </span>
                      <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full text-slate-300">
                        Year {course.academicYear}, Sem {course.semester}
                      </span>
                    </div>
                    <div className="font-semibold text-xs text-slate-100">{course.title}</div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                      {course.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400">
                      <span>⚡ {course.creditHours} Credits</span>
                      <span>•</span>
                      <span>🎯 {course.learningObjectives?.length || 0} Objectives</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Learning Materials & Documents */}
      {activeSubTab === 'resources' && (
        <div className="space-y-5">
          {/* Header & Upload Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-400" />
                Verified Learning Resources & Documents
              </h3>
              <p className="text-xs text-slate-400">
                Official lecture notes, handouts, lab manuals, and exam preparation documents from Ethiopian universities & verified Telegram channels.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setUploadError('');
                  setShowUploadModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/30"
              >
                <Upload className="h-4 w-4" />
                Upload Document
              </button>
            </div>
          </div>

          {/* Cascading Filter Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            {/* Top Row: University, Year, Semester, Cascading Course */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* University Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  1. University
                </label>
                <select
                  value={selectedResUni}
                  onChange={(e) => {
                    setSelectedResUni(e.target.value);
                    setSelectedResCourse('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">🏛️ All Universities (National)</option>
                  {universities.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.shortCode} — {u.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  2. Academic Year
                </label>
                <select
                  value={resYear}
                  onChange={(e) => {
                    setResYear(e.target.value);
                    setSelectedResCourse('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">📅 All Years (1-4)</option>
                  <option value="1">1️⃣ Year 1 (Freshman)</option>
                  <option value="2">2️⃣ Year 2 (Sophomore)</option>
                  <option value="3">3️⃣ Year 3 (Junior)</option>
                  <option value="4">4️⃣ Year 4 (Senior)</option>
                </select>
              </div>

              {/* Semester Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  3. Semester
                </label>
                <select
                  value={resSem}
                  onChange={(e) => {
                    setResSem(e.target.value);
                    setSelectedResCourse('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">🗓️ All Semesters</option>
                  <option value="1">1️⃣ Semester 1</option>
                  <option value="2">2️⃣ Semester 2</option>
                </select>
              </div>

              {/* Course Filter (Cascading) */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  4. Course ({filteredResCourses.length} available)
                </label>
                <select
                  value={selectedResCourse}
                  onChange={(e) => setSelectedResCourse(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">📚 All Courses</option>
                  {filteredResCourses.map((c) => (
                    <option key={c._id} value={c._id}>
                      [{c.courseCode}] {c.title} (Y{c.academicYear}S{c.semester})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bottom Row: Document Format Filter, Category, Search */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center pt-2 border-t border-slate-800/80">
              {/* Document Format Filter Pills */}
              <div className="lg:col-span-5 flex items-center gap-1.5 overflow-x-auto">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
                  Format:
                </span>
                {[
                  { id: '', label: 'All Formats' },
                  { id: 'pdf', label: '📄 PDF' },
                  { id: 'ppt', label: '📊 PPT / PPTX' },
                  { id: 'doc', label: '📝 DOC / DOCX' },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => setFormatFilter(fmt.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      formatFilter === fmt.id
                        ? 'bg-emerald-600 text-white font-bold shadow-sm shadow-emerald-600/30'
                        : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              {/* Document Type Filter */}
              <div className="lg:col-span-4">
                <select
                  value={docFilter}
                  onChange={(e) => setDocFilter(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">📑 All Categories</option>
                  <option value="lecture_notes">📖 Lecture Notes</option>
                  <option value="student_handout">📑 Student Handouts</option>
                  <option value="lab_manual">🧪 Lab Manuals</option>
                  <option value="exam_prep">📝 Exam Preparation & Archives</option>
                  <option value="project_guide">💻 Project Guides</option>
                  <option value="reference_material">📚 Reference Materials</option>
                </select>
              </div>

              {/* Search Input */}
              <div className="lg:col-span-3 relative">
                <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 top-2" />
                <input
                  type="text"
                  placeholder="Search titles..."
                  value={resSearch}
                  onChange={(e) => setResSearch(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Resources Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resources.length === 0 ? (
              <div className="col-span-3 text-center py-12 bg-slate-900/60 rounded-2xl border border-slate-800 text-slate-400 text-xs">
                No learning materials matching this filter. Click "Upload Document" to contribute files or links.
              </div>
            ) : (
              resources.map((res) => (
                <div
                  key={res._id}
                  className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-slate-700 transition-all shadow-md group"
                >
                  <div className="space-y-2.5">
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {res.university?.shortCode || 'National'}
                        </span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {res.fileFormat}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          res.verificationStatus === 'verified'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}
                      >
                        {res.verificationStatus === 'verified' ? '✅ Verified' : '⏳ Pending'}
                      </span>
                    </div>

                    {/* Course Code & Title */}
                    <div>
                      {res.course?.courseCode && (
                        <div className="text-[11px] font-mono font-semibold text-indigo-400 mb-0.5">
                          {res.course.courseCode} — Year {res.academicYear || 1}, Sem {res.semester || 1}
                        </div>
                      )}
                      <div className="font-bold text-xs text-white group-hover:text-emerald-400 transition-colors leading-tight">
                        {res.title}
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed">
                      {res.description}
                    </p>

                    {/* Source / Provenance Note */}
                    <div className="text-[10px] text-slate-400 bg-slate-800/40 p-2 rounded-xl border border-slate-800 space-y-1">
                      <div className="flex items-center gap-1 text-slate-300 font-medium truncate">
                        <span>🏛️ {res.university?.name || 'Ethiopian University'}</span>
                      </div>
                      {res.sourceDocument && (
                        <div className="truncate text-slate-400">
                          {res.sourceDocument.includes('t.me') ? '📢 Telegram: ' : '🔗 Source: '}
                          <a
                            href={res.sourceUrl || '#'}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-400 hover:underline"
                          >
                            {res.sourceDocument}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-[10px] text-slate-500">
                      📥 {res.downloadCount || 0} downloads
                    </span>
                    <a
                      href={`/api/education/resources/download/${res._id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-emerald-600/30"
                    >
                      <Download className="h-3.5 w-3.5" /> Download File
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Practice Assessments */}
      {activeSubTab === 'assessments' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                Examinations & Practice Assessments
              </h3>
              <p className="text-xs text-slate-400">
                Self-evaluation quizzes, midterm preparation, and exit-exam style practice questions with protected answer keys.
              </p>
            </div>
          </div>

          {!activeQuiz ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assessments.length === 0 ? (
                <div className="col-span-3 text-center py-12 bg-slate-900/60 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                  No practice assessments registered for this subject yet. You can also generate an AI quiz in the AI Tutor tab.
                </div>
              ) : (
                assessments.map((a) => (
                  <div
                    key={a._id}
                    className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono uppercase bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">
                          {a.assessmentType}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          ⏱️ {a.timeLimitMinutes} mins
                        </span>
                      </div>
                      <div className="font-semibold text-sm text-white mb-1">{a.title}</div>
                      <p className="text-xs text-slate-400 line-clamp-2">{a.instructions}</p>
                      <div className="mt-3 text-[11px] text-slate-500">
                        Difficulty: <span className="text-slate-300 font-medium capitalize">{a.difficulty}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleStartPractice(a._id)}
                      className="mt-4 w-full py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium text-xs transition-all shadow-md shadow-emerald-600/20"
                    >
                      Start Practice Assessment
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            /* Active Quiz Interface */
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h4 className="font-bold text-white text-base">{activeQuiz.assessment.title}</h4>
                  <p className="text-xs text-slate-400">{activeQuiz.assessment.instructions}</p>
                </div>
                <button
                  onClick={() => setActiveQuiz(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ✕ Close Assessment
                </button>
              </div>

              {/* Questions */}
              <div className="space-y-6">
                {activeQuiz.questions.map((q, idx) => (
                  <div key={q.id} className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-3">
                    <div className="text-xs font-semibold text-slate-200">
                      <span className="text-emerald-400 font-mono mr-2">Q{idx + 1}.</span>
                      {q.questionText}
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt) => (
                        <label
                          key={opt.optionId}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                            quizAnswers[q.id] === opt.optionId
                              ? 'bg-emerald-500/10 border-emerald-500/50 text-white'
                              : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question_${q.id}`}
                            value={opt.optionId}
                            checked={quizAnswers[q.id] === opt.optionId}
                            onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: opt.optionId })}
                            className="hidden"
                          />
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            {opt.optionId}
                          </span>
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Submit Button & Results */}
              {!quizResult ? (
                <button
                  onClick={handleSubmitQuiz}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all"
                >
                  Submit Assessment for Grading
                </button>
              ) : (
                <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-white text-sm">Assessment Results</h5>
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      Score: {quizResult.score} / {quizResult.totalPossible} ({quizResult.percentage}%)
                    </span>
                  </div>
                  <div className="text-xs text-slate-300">
                    Status: <span className="font-bold text-emerald-400">{quizResult.passed ? 'PASSED ✅' : 'NEEDS IMPROVEMENT 🔄'}</span>
                  </div>
                  <button
                    onClick={() => setActiveQuiz(null)}
                    className="px-4 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs hover:bg-slate-700"
                  >
                    Done & Return to Assessments
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Worked Projects */}
      {activeSubTab === 'projects' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Project Library
            </h4>
            {projects.map((p) => (
              <button
                key={p._id}
                onClick={() => setSelectedProject(p)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                  selectedProject?._id === p._id
                    ? 'bg-indigo-500/10 border-indigo-500 text-white font-semibold'
                    : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="capitalize text-[10px] text-indigo-400 font-mono">
                    {p.difficulty}
                  </span>
                  <span className="text-[10px] text-slate-500">{p.category}</span>
                </div>
                <div>{p.title}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
            {selectedProject ? (
              <>
                <div className="border-b border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase font-bold">
                        {selectedProject.difficulty}
                      </span>
                      {selectedProject.courseCode && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                          Course: {selectedProject.courseCode}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500 capitalize">{selectedProject.category}</span>
                    </div>
                    <h3 className="font-bold text-lg text-white mt-1.5">{selectedProject.title}</h3>
                    <p className="text-xs text-slate-300 mt-1">{selectedProject.description}</p>
                  </div>

                  {selectedProject.sourceCodeUrl && (
                    <a
                      href={selectedProject.sourceCodeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 hover:border-emerald-500/50 transition-all shadow-md whitespace-nowrap self-start sm:self-auto"
                    >
                      <Code2 className="h-4 w-4 text-emerald-400" />
                      <span>GitHub Repository</span>
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  )}
                </div>

                {selectedProject.recommendedTechnologies?.length > 0 && (
                  <div>
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Recommended Stack
                    </h5>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedProject.recommendedTechnologies.map((t, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProject.databaseDesign && (
                  <div>
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Database Architecture
                    </h5>
                    <div className="p-3 bg-slate-950 rounded-xl text-xs font-mono text-emerald-400 border border-slate-800/80">
                      {selectedProject.databaseDesign}
                    </div>
                  </div>
                )}

                {selectedProject.steps?.length > 0 && (
                  <div className="space-y-3">
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Implementation Steps
                    </h5>
                    {selectedProject.steps.map((s, idx) => (
                      <div key={idx} className="p-3 bg-slate-800/40 rounded-xl border border-slate-800 space-y-1.5">
                        <div className="font-bold text-xs text-indigo-300">
                          Step {s.stepNumber}: {s.title}
                        </div>
                        <p className="text-xs text-slate-300">{s.description}</p>
                        {s.codeSnippet && (
                          <pre className="p-2 bg-slate-950 rounded text-[11px] font-mono text-slate-200 overflow-x-auto border border-slate-850">
                            <code>{s.codeSnippet}</code>
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs">
                Select a project from the library to view guide and code.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: AI CS Tutor */}
      {activeSubTab === 'tutor' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col h-[600px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" />
                AI Computer Science Tutor
              </h3>
              <p className="text-xs text-slate-400">
                Grounded tutoring using verified curriculum documents for{' '}
                <span className="text-emerald-400">{selectedUni?.name || 'Ethiopian Universities'}</span>
                {selectedCourse && (
                  <> • <span className="text-indigo-400">{selectedCourse.title}</span></>
                )}
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-500/10 text-violet-400 border border-violet-500/20">
              Gemini 1.5 Flash Grounded
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-2">
            {tutorMessages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl text-xs max-w-2xl leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-auto bg-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-800/80 border border-slate-700/60 text-slate-200 rounded-bl-none space-y-2'
                }`}
              >
                <div>{m.content}</div>

                {m.sourcesUsed?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-700/60 text-[10px] text-slate-400">
                    <span className="font-semibold text-emerald-400">📚 Grounded in Verified Documents:</span>
                    <ul className="list-disc list-inside mt-0.5 space-y-0.5">
                      {m.sourcesUsed.map((s, sIdx) => (
                        <li key={sIdx}>{s.title} ({s.verificationStatus})</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
            {tutorLoading && (
              <div className="p-3 bg-slate-800/50 rounded-2xl text-xs text-slate-400 max-w-xs animate-pulse">
                Thinking and referencing course notes...
              </div>
            )}
          </div>

          {/* Input Form */}
          <form onSubmit={handleAskTutor} className="mt-4 flex gap-2">
            <input
              type="text"
              value={tutorQuery}
              onChange={(e) => setTutorQuery(e.target.value)}
              placeholder="Ask anything about algorithms, code, database queries, or exam questions..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={tutorLoading || !tutorQuery.trim()}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Ask Tutor
            </button>
          </form>
        </div>
      )}

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Upload className="h-4 w-4 text-emerald-400" />
                Upload Course Learning Material
              </h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                ⚠️ {uploadError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-3.5">
              {/* Select Target Course */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Target Course <span className="text-rose-400">*</span>
                </label>
                <select
                  value={uploadCourseId || selectedCourse?._id || ''}
                  onChange={(e) => setUploadCourseId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      [{c.courseCode}] {c.title} (Year {c.academicYear}, Sem {c.semester})
                    </option>
                  ))}
                </select>
              </div>

              {/* Document Title */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Document Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g. AAU Data Structures Lecture Notes: Binary Trees & Heaps"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Description / Topic Coverage
                </label>
                <textarea
                  rows={2}
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  placeholder="Summary of lecture contents, chapter topics, or instructions..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Document Type & Provenance Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Document Category
                  </label>
                  <select
                    value={uploadDocType}
                    onChange={(e) => setUploadDocType(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                  >
                    <option value="lecture_notes">📖 Lecture Notes</option>
                    <option value="student_handout">📑 Student Handout</option>
                    <option value="course_outline">📜 Course Outline</option>
                    <option value="reference_material">📚 Reference Book / Guide</option>
                    <option value="exam_prep">📝 Exam Preparation / Archive</option>
                    <option value="lab_manual">🧪 Lab Manual</option>
                    <option value="project_guide">💻 Project Guide</option>
                    <option value="assignment">✏️ Assignment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Source Provenance
                  </label>
                  <select
                    value={uploadProvenance}
                    onChange={(e) => setUploadProvenance(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                  >
                    <option value="official_university">🏛️ Official University Website</option>
                    <option value="telegram_channel">📢 Telegram Community / Channel (e.g. https://t.me/onlineharamay)</option>
                    <option value="admin_uploaded">👤 Lecturer / Student Contributed</option>
                    <option value="ai_generated">🤖 AI Study Guide</option>
                  </select>
                </div>
              </div>

              {/* Source URL or Telegram Channel Link */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Source URL or Telegram Group / Channel Link
                </label>
                <input
                  type="text"
                  value={uploadSourceUrl}
                  onChange={(e) => setUploadSourceUrl(e.target.value)}
                  placeholder="https://t.me/ethio_computer_science or university URL"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              {/* File Attachment */}
              <div className="pt-1">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Attach Document File <span className="text-slate-500 font-normal">(.pdf, .docx, .pptx, .txt - max 25MB)</span>
                </label>
                <div className="border border-dashed border-slate-700 rounded-xl p-3 text-center bg-slate-800/40 hover:bg-slate-800/60 transition-colors">
                  <input
                    type="file"
                    accept=".pdf,.docx,.doc,.pptx,.ppt,.txt"
                    onChange={(e) => setUploadFile(e.target.files[0])}
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-500 cursor-pointer"
                  />
                  {uploadFile && (
                    <div className="mt-2 text-[11px] text-emerald-400 font-medium">
                      Selected: {uploadFile.name} ({(uploadFile.size / 1024).toFixed(1)} KB)
                    </div>
                  )}
                </div>
              </div>

              {/* OR External URL */}
              <div>
                <div className="text-center my-1 text-[11px] text-slate-500 uppercase font-semibold">
                  — or provide online document URL —
                </div>
                <input
                  type="url"
                  value={uploadFileUrl}
                  onChange={(e) => setUploadFileUrl(e.target.value)}
                  placeholder="https://... (Direct PDF / Google Drive / Document link)"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/30 disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {isUploading ? 'Uploading & Processing...' : 'Upload & Publish Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EducationCenter;

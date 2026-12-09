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
  Plus,
  Edit,
  Trash2,
  Play,
  Video,
  Eye,
  X,
  Layers,
  FileCheck,
  AlertCircle,
  Check,
} from 'lucide-react';

const EducationCenter = () => {
  const { user, t, language } = useAuth();
  const isAdmin = Boolean(
    user && (user.role === 'admin' || user.role === 'moderator' || user.isAdmin === true)
  );

  const [activeSubTab, setActiveSubTab] = useState('universities');
  const [actionMessage, setActionMessage] = useState(null);

  const showNotification = (type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage(null), 5000);
  };

  // -------------------------------------------------------------
  // Universities & Courses State
  // -------------------------------------------------------------
  const [universities, setUniversities] = useState([]);
  const [selectedUni, setSelectedUni] = useState(null);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [curriculumLevel, setCurriculumLevel] = useState(''); // '' | 'grade_9_10' | 'remedial' | 'freshman' | 'university'
  const [curriculumYear, setCurriculumYear] = useState('');
  const [curriculumSem, setCurriculumSem] = useState('');
  const [lessonModalCourse, setLessonModalCourse] = useState(null);
  const [activeUnitIdx, setActiveUnitIdx] = useState(0);
  const [offlineCourses, setOfflineCourses] = useState(() => {
    try {
      const raw = localStorage.getItem('shelema_offline_courses');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [showOfflineOnly, setShowOfflineOnly] = useState(false);

  // Course Add / Edit Modal
  const [showCourseModal, setShowCourseModal] = useState(null); // 'create' | 'edit' | null
  const [courseForm, setCourseForm] = useState({
    id: '',
    title: '',
    courseCode: '',
    creditHours: 3,
    ects: 5,
    educationLevel: 'university',
    academicYear: 1,
    semester: 1,
    universityId: '',
    description: '',
    prerequisites: '',
    learningObjectives: '',
    sourceUrl: '',
  });
  const [courseSaving, setCourseSaving] = useState(false);
  const [courseError, setCourseError] = useState('');

  // -------------------------------------------------------------
  // Resources & Learning Materials State
  // -------------------------------------------------------------
  const [resources, setResources] = useState([]);
  const [docFilter, setDocFilter] = useState('');
  const [selectedResUni, setSelectedResUni] = useState('');
  const [resLevel, setResLevel] = useState('');
  const [resYear, setResYear] = useState('');
  const [resSem, setResSem] = useState('');
  const [selectedResCourse, setSelectedResCourse] = useState('');
  const [formatFilter, setFormatFilter] = useState('');
  const [resSearch, setResSearch] = useState('');

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTab, setUploadTab] = useState('document'); // 'document' | 'video' | 'exam'
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadDocType, setUploadDocType] = useState('lecture_notes');
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadFileUrl, setUploadFileUrl] = useState('');
  const [uploadVideoUrl, setUploadVideoUrl] = useState('');
  const [uploadInstructor, setUploadInstructor] = useState('');
  const [uploadDuration, setUploadDuration] = useState('');
  const [uploadProvenance, setUploadProvenance] = useState('official_university');
  const [uploadSourceUrl, setUploadSourceUrl] = useState('');
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Edit Resource Modal State
  const [editResourceModal, setEditResourceModal] = useState(null);
  const [editResourceForm, setEditResourceForm] = useState({
    id: '',
    title: '',
    description: '',
    documentType: 'lecture_notes',
    provenanceType: 'official_university',
    fileUrl: '',
    videoUrl: '',
    sourceUrl: '',
    sourceDocument: '',
    instructorName: '',
    durationMinutes: 0,
    verificationStatus: 'verified',
  });
  const [isEditingResource, setIsEditingResource] = useState(false);
  const [editResourceError, setEditResourceError] = useState('');

  // Video Player Modal State
  const [activeVideo, setActiveVideo] = useState(null);

  // -------------------------------------------------------------
  // Assessments & Exams State
  // -------------------------------------------------------------
  const [assessments, setAssessments] = useState([]);
  const [assessmentLevel, setAssessmentLevel] = useState('');
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);

  // Exam Add / Edit Modal
  const [showExamModal, setShowExamModal] = useState(null); // 'create' | 'edit' | null
  const [examForm, setExamForm] = useState({
    id: '',
    title: '',
    courseId: '',
    assessmentType: 'quiz',
    timeLimitMinutes: 30,
    totalMarks: 100,
    difficulty: 'intermediate',
    instructions: '',
    provenance: 'Ethiopian University CS Department',
  });
  const [examSaving, setExamSaving] = useState(false);
  const [examError, setExamError] = useState('');

  // Exam Inspection & Answers Modal (Admin)
  const [inspectExam, setInspectExam] = useState(null);
  const [loadingInspection, setLoadingInspection] = useState(false);

  // Add Question to Exam Modal
  const [showAddQuestionModal, setShowAddQuestionModal] = useState(false);
  const [questionForm, setQuestionForm] = useState({
    questionText: '',
    questionType: 'multiple_choice',
    options: [
      { optionId: 'A', text: '', isCorrect: true, explanation: '' },
      { optionId: 'B', text: '', isCorrect: false, explanation: '' },
      { optionId: 'C', text: '', isCorrect: false, explanation: '' },
      { optionId: 'D', text: '', isCorrect: false, explanation: '' },
    ],
    correctAnswerText: '',
    generalExplanation: '',
    points: 1,
    subjectArea: '',
  });
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);

  // -------------------------------------------------------------
  // Projects State
  // -------------------------------------------------------------
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  // -------------------------------------------------------------
  // AI Tutor State
  // -------------------------------------------------------------
  const [tutorQuery, setTutorQuery] = useState('');
  const [tutorMessages, setTutorMessages] = useState([
    {
      role: 'assistant',
      content:
        '👋 Welcome! I am your AI Computer Science Tutor. Select a university and course, then ask any question about algorithms, code, database design, past exams, or exam prep.',
      sourcesUsed: [],
      isGrounded: false,
    },
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Helper: Extract YouTube ID
  const getYouTubeId = (url) => {
    if (!url) return null;
    const match = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
    );
    return match ? match[1] : null;
  };

  // -------------------------------------------------------------
  // Fetch initial universities
  // -------------------------------------------------------------
  useEffect(() => {
    api
      .get('/education/universities')
      .then((res) => {
        const unis = res.data.universities || [];
        setUniversities(unis);
        if (unis.length > 0 && !selectedUni) {
          setSelectedUni(unis[0]);
        }
      })
      .catch((err) => console.error('Failed to load universities', err));
  }, []);

  // Fetch courses when selected university or education level changes
  const fetchCourses = async (targetUni = selectedUni, targetLevel = curriculumLevel) => {
    if (!targetUni && !targetLevel) return;
    setLoadingCourses(true);
    try {
      const params = new URLSearchParams();
      params.set('limit', '100');
      if (targetLevel) {
        params.set('educationLevel', targetLevel);
        if (targetLevel === 'university' && targetUni) {
          params.set('universityId', targetUni._id);
        }
      } else if (targetUni) {
        params.set('universityId', targetUni._id);
      }
      const res = await api.get(`/education/courses?${params.toString()}`);
      const cList = res.data.courses || [];
      setCourses(cList);
      if (cList.length > 0 && (!selectedCourse || !cList.some((c) => c._id === selectedCourse._id))) {
        setSelectedCourse(cList[0]);
      }
    } catch (err) {
      console.error('Failed to load courses', err);
    } finally {
      setLoadingCourses(false);
    }
  };

  useEffect(() => {
    if (selectedUni || curriculumLevel) {
      fetchCourses(selectedUni, curriculumLevel);
    }
  }, [selectedUni, curriculumLevel]);

  // Fetch resources when filters or tab change
  const fetchResources = async () => {
    let url = '/education/resources?limit=60';
    if (selectedResCourse) {
      url += `&courseId=${selectedResCourse}`;
    } else if (selectedResUni) {
      url += `&universityId=${selectedResUni}`;
    } else if (!resLevel && selectedCourse) {
      url += `&courseId=${selectedCourse._id}`;
    }
    if (resLevel) {
      url += `&educationLevel=${resLevel}`;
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

  // Fetch assessments
  const fetchAssessments = async () => {
    let url = '/education/assessments?limit=40';
    if (assessmentLevel === 'selected' && selectedCourse) {
      url += `&courseId=${selectedCourse._id}`;
    } else if (assessmentLevel && assessmentLevel !== 'selected') {
      url += `&educationLevel=${assessmentLevel}`;
    }
    try {
      const res = await api.get(url);
      setAssessments(res.data.assessments || []);
    } catch (err) {
      console.error('Failed to fetch assessments:', err);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'resources' || activeSubTab === 'videos') {
      fetchResources();
    } else if (activeSubTab === 'assessments') {
      fetchAssessments();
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
    assessmentLevel,
    selectedResUni,
    selectedResCourse,
    resLevel,
    resYear,
    resSem,
    formatFilter,
    docFilter,
    resSearch,
  ]);

  // -------------------------------------------------------------
  // Course Handlers (Create, Update, Delete)
  // -------------------------------------------------------------
  const handleOpenCourseModal = (mode, courseToEdit = null) => {
    setCourseError('');
    setShowCourseModal(mode);
    if (mode === 'edit' && courseToEdit) {
      setCourseForm({
        id: courseToEdit._id,
        title: courseToEdit.title,
        courseCode: courseToEdit.courseCode,
        creditHours: courseToEdit.creditHours || 3,
        ects: courseToEdit.ects || 5,
        educationLevel: courseToEdit.educationLevel || 'university',
        academicYear: courseToEdit.academicYear || 1,
        semester: courseToEdit.semester || 1,
        universityId: courseToEdit.university?._id || selectedUni?._id || '',
        description: courseToEdit.description || '',
        prerequisites: (courseToEdit.prerequisites || []).join(', '),
        learningObjectives: (courseToEdit.learningObjectives || []).join('\n'),
        sourceUrl: courseToEdit.sourceUrl || '',
      });
    } else {
      const defaultLevel = curriculumLevel || 'university';
      const moeUni = universities.find((u) => u.shortCode === 'MOE');
      setCourseForm({
        id: '',
        title: '',
        courseCode: '',
        creditHours: 3,
        ects: 5,
        educationLevel: defaultLevel,
        academicYear: defaultLevel === 'grade_9_10' ? 9 : 1,
        semester: 1,
        universityId:
          defaultLevel !== 'university' && moeUni
            ? moeUni._id
            : selectedUni?._id || (universities[0]?._id || ''),
        description: '',
        prerequisites: '',
        learningObjectives: '',
        sourceUrl: '',
      });
    }
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    if (!courseForm.title.trim() || !courseForm.courseCode.trim()) {
      setCourseError('Please provide both course title and course code.');
      return;
    }
    setCourseSaving(true);
    setCourseError('');

    const payload = {
      title: courseForm.title.trim(),
      courseCode: courseForm.courseCode.trim().toUpperCase(),
      creditHours: parseInt(courseForm.creditHours, 10) || 3,
      ects: parseInt(courseForm.ects, 10) || 5,
      educationLevel: courseForm.educationLevel || 'university',
      academicYear: parseInt(courseForm.academicYear, 10) || 1,
      semester: parseInt(courseForm.semester, 10) || 1,
      universityId: courseForm.universityId || selectedUni?._id,
      description: courseForm.description.trim(),
      prerequisites: courseForm.prerequisites
        ? courseForm.prerequisites.split(',').map((p) => p.trim()).filter(Boolean)
        : [],
      learningObjectives: courseForm.learningObjectives
        ? courseForm.learningObjectives.split('\n').map((l) => l.trim()).filter(Boolean)
        : [],
      sourceUrl: courseForm.sourceUrl.trim(),
    };

    try {
      if (showCourseModal === 'edit' && courseForm.id) {
        await api.put(`/education/courses/${courseForm.id}`, payload);
        showNotification('success', `Course "${payload.courseCode}" updated successfully.`);
      } else {
        await api.post('/education/courses', payload);
        showNotification('success', `Course "${payload.courseCode}" added successfully.`);
      }
      setShowCourseModal(null);
      fetchCourses();
    } catch (err) {
      setCourseError(err.response?.data?.message || err.message || 'Failed to save course.');
    } finally {
      setCourseSaving(false);
    }
  };

  const handleDeleteCourse = async (courseId, courseCode) => {
    if (!window.confirm(`Are you sure you want to delete course ${courseCode}? This will also delete related resources and assessments.`)) {
      return;
    }
    try {
      await api.delete(`/education/courses/${courseId}`);
      showNotification('success', `Course ${courseCode} deleted.`);
      fetchCourses();
    } catch (err) {
      alert('Failed to delete course: ' + (err.response?.data?.message || err.message));
    }
  };

  // -------------------------------------------------------------
  // Resource Handlers (Upload, Update, Delete, Verify)
  // -------------------------------------------------------------
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      setUploadError('Please provide a title.');
      return;
    }
    const targetCourse = uploadCourseId || selectedCourse?._id;
    if (!targetCourse) {
      setUploadError('Please select a course for this resource.');
      return;
    }

    setIsUploading(true);
    setUploadError('');

    try {
      const srcDoc = uploadSourceUrl.includes('onlineharamay')
        ? `Haramaya Online Telegram Community (${uploadSourceUrl})`
        : uploadSourceUrl.includes('t.me')
        ? `Telegram Community (${uploadSourceUrl})`
        : uploadSourceUrl;

      // Video Tutorial mode
      if (uploadTab === 'video') {
        await api.post('/education/resources/upload', {
          title: uploadTitle.trim(),
          description: uploadDescription.trim(),
          courseId: targetCourse,
          documentType: 'video_tutorial',
          provenanceType: uploadProvenance || 'youtube_channel',
          fileFormat: uploadVideoUrl.includes('youtu') ? 'youtube' : 'video',
          videoUrl: uploadVideoUrl.trim(),
          fileUrl: uploadVideoUrl.trim() || 'https://www.youtube.com',
          instructorName: uploadInstructor.trim(),
          durationMinutes: parseInt(uploadDuration, 10) || 0,
          sourceUrl: uploadSourceUrl.trim() || uploadVideoUrl.trim(),
          sourceDocument: uploadInstructor ? `Video Lecture by ${uploadInstructor}` : 'Video Tutorial',
        });
      } else if (uploadFile) {
        // Document / File upload mode
        const formData = new FormData();
        formData.append('document', uploadFile);
        formData.append('title', uploadTitle.trim());
        formData.append('description', uploadDescription.trim());
        formData.append('courseId', targetCourse);
        formData.append(
          'documentType',
          uploadTab === 'exam' ? 'past_exam' : uploadDocType
        );
        formData.append('provenanceType', uploadProvenance);
        formData.append('sourceUrl', uploadSourceUrl.trim());
        formData.append('sourceDocument', srcDoc);

        await api.post('/education/resources/upload', formData);
      } else if (uploadFileUrl) {
        // External link mode
        await api.post('/education/resources/upload', {
          title: uploadTitle.trim(),
          description: uploadDescription.trim(),
          courseId: targetCourse,
          documentType: uploadTab === 'exam' ? 'past_exam' : uploadDocType,
          provenanceType: uploadProvenance,
          fileUrl: uploadFileUrl.trim(),
          sourceUrl: uploadSourceUrl.trim(),
          sourceDocument: srcDoc,
        });
      } else {
        setUploadError('Please either attach a file or provide a video/document URL.');
        setIsUploading(false);
        return;
      }

      // Success
      setShowUploadModal(false);
      setUploadTitle('');
      setUploadDescription('');
      setUploadFile(null);
      setUploadFileUrl('');
      setUploadVideoUrl('');
      setUploadInstructor('');
      setUploadDuration('');
      setUploadSourceUrl('');
      showNotification('success', 'Resource uploaded and published successfully!');
      fetchResources();
    } catch (err) {
      setUploadError(err.response?.data?.message || err.message || 'Failed to upload resource.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenEditResource = (res) => {
    setEditResourceError('');
    setEditResourceForm({
      id: res._id,
      title: res.title,
      description: res.description || '',
      documentType: res.documentType || 'lecture_notes',
      provenanceType: res.provenanceType || 'official_university',
      fileUrl: res.fileUrl || '',
      videoUrl: res.videoUrl || '',
      sourceUrl: res.sourceUrl || '',
      sourceDocument: res.sourceDocument || '',
      instructorName: res.instructorName || '',
      durationMinutes: res.durationMinutes || 0,
      verificationStatus: res.verificationStatus || 'verified',
    });
    setEditResourceModal(res);
  };

  const handleUpdateResourceSubmit = async (e) => {
    e.preventDefault();
    if (!editResourceForm.title.trim()) {
      setEditResourceError('Title is required.');
      return;
    }
    setIsEditingResource(true);
    setEditResourceError('');

    try {
      await api.put(`/education/resources/${editResourceForm.id}`, {
        title: editResourceForm.title.trim(),
        description: editResourceForm.description.trim(),
        documentType: editResourceForm.documentType,
        provenanceType: editResourceForm.provenanceType,
        fileUrl: editResourceForm.fileUrl.trim(),
        videoUrl: editResourceForm.videoUrl.trim(),
        sourceUrl: editResourceForm.sourceUrl.trim(),
        sourceDocument: editResourceForm.sourceDocument.trim(),
        instructorName: editResourceForm.instructorName.trim(),
        durationMinutes: parseInt(editResourceForm.durationMinutes, 10) || 0,
        verificationStatus: editResourceForm.verificationStatus,
      });

      setEditResourceModal(null);
      showNotification('success', 'Resource updated successfully.');
      fetchResources();
    } catch (err) {
      setEditResourceError(err.response?.data?.message || err.message || 'Failed to update.');
    } finally {
      setIsEditingResource(false);
    }
  };

  const handleDeleteResource = async (resId, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await api.delete(`/education/resources/${resId}`);
      showNotification('success', `Deleted "${title}".`);
      fetchResources();
    } catch (err) {
      alert('Failed to delete resource: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleToggleVerify = async (resId, currentStatus) => {
    const nextStatus = currentStatus === 'verified' ? 'pending_review' : 'verified';
    try {
      await api.patch(`/education/resources/${resId}/verify`, {
        verificationStatus: nextStatus,
      });
      showNotification(
        'success',
        `Resource marked as ${nextStatus === 'verified' ? 'Verified ✅' : 'Pending ⏳'}`
      );
      fetchResources();
    } catch (err) {
      alert('Verification update failed: ' + err.message);
    }
  };

  // -------------------------------------------------------------
  // Assessment & Exam Handlers
  // -------------------------------------------------------------
  const handleOpenExamModal = (mode, examToEdit = null) => {
    setExamError('');
    setShowExamModal(mode);
    if (mode === 'edit' && examToEdit) {
      setExamForm({
        id: examToEdit._id,
        title: examToEdit.title,
        courseId: examToEdit.course?._id || selectedCourse?._id || '',
        assessmentType: examToEdit.assessmentType || 'quiz',
        timeLimitMinutes: examToEdit.timeLimitMinutes || 30,
        totalMarks: examToEdit.totalMarks || 100,
        difficulty: examToEdit.difficulty || 'intermediate',
        instructions: examToEdit.instructions || '',
        provenance: examToEdit.provenance || 'Ethiopian University CS Department',
      });
    } else {
      setExamForm({
        id: '',
        title: '',
        courseId: selectedCourse?._id || (courses[0]?._id || ''),
        assessmentType: 'quiz',
        timeLimitMinutes: 30,
        totalMarks: 100,
        difficulty: 'intermediate',
        instructions: '',
        provenance: 'Ethiopian University CS Department',
      });
    }
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (!examForm.title.trim() || !examForm.courseId) {
      setExamError('Please provide exam title and select a course.');
      return;
    }
    setExamSaving(true);
    setExamError('');

    try {
      if (showExamModal === 'edit' && examForm.id) {
        await api.put(`/education/assessments/${examForm.id}`, examForm);
        showNotification('success', `Exam "${examForm.title}" updated.`);
      } else {
        await api.post('/education/assessments', examForm);
        showNotification('success', `Exam "${examForm.title}" created successfully.`);
      }
      setShowExamModal(null);
      fetchAssessments();
    } catch (err) {
      setExamError(err.response?.data?.message || err.message || 'Failed to save exam.');
    } finally {
      setExamSaving(false);
    }
  };

  const handleDeleteExam = async (examId, title) => {
    if (!window.confirm(`Delete exam "${title}" and all its questions?`)) return;
    try {
      await api.delete(`/education/assessments/${examId}`);
      showNotification('success', `Exam "${title}" deleted.`);
      fetchAssessments();
    } catch (err) {
      alert('Failed to delete exam: ' + err.message);
    }
  };

  // Inspect Exam (Admin mode with answers revealed)
  const handleInspectExam = async (examId) => {
    setLoadingInspection(true);
    try {
      const res = await api.get(`/education/assessments/${examId}/admin`);
      setInspectExam(res.data);
    } catch (err) {
      alert('Failed to load exam details with answers: ' + err.message);
    } finally {
      setLoadingInspection(false);
    }
  };

  // Add Question to Exam
  const handleAddQuestionSubmit = async (e) => {
    e.preventDefault();
    if (!questionForm.questionText.trim()) return;
    setIsAddingQuestion(true);
    try {
      await api.post(`/education/assessments/${inspectExam.assessment._id}/questions`, questionForm);
      showNotification('success', 'Question added to assessment.');
      setShowAddQuestionModal(false);
      // Refresh inspection view
      handleInspectExam(inspectExam.assessment._id);
    } catch (err) {
      alert('Failed to add question: ' + err.message);
    } finally {
      setIsAddingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (assessmentId, questionId) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await api.delete(`/education/assessments/${assessmentId}/questions/${questionId}`);
      showNotification('success', 'Question deleted.');
      handleInspectExam(assessmentId);
    } catch (err) {
      alert('Failed to delete question: ' + err.message);
    }
  };

  // Start Assessment Practice (Student Mode)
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

  // -------------------------------------------------------------
  // AI Tutor
  // -------------------------------------------------------------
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

  // -------------------------------------------------------------
  // Filters & Filtered Lists
  // -------------------------------------------------------------
  const toggleOfflineCourse = (course) => {
    if (!course?._id) return;
    setOfflineCourses((prev) => {
      const next = { ...prev };
      if (next[course._id]) {
        delete next[course._id];
        showNotification('success', `Removed "${course.courseCode}" from offline notes.`);
      } else {
        next[course._id] = course;
        showNotification('success', `Saved "${course.courseCode}" lessons for offline study!`);
      }
      try {
        localStorage.setItem('shelema_offline_courses', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const baseCoursesForCurriculum = showOfflineOnly ? Object.values(offlineCourses) : courses;
  const filteredCurriculumCourses = baseCoursesForCurriculum.filter((c) => {
    if (curriculumLevel && (c.educationLevel || 'university') !== curriculumLevel) return false;
    if (curriculumYear && c.academicYear !== parseInt(curriculumYear, 10)) return false;
    if (curriculumSem && c.semester !== parseInt(curriculumSem, 10)) return false;
    return true;
  });

  const filteredResCourses = courses.filter((c) => {
    if (resLevel && (c.educationLevel || 'university') !== resLevel) return false;
    if (resYear && c.academicYear !== parseInt(resYear, 10)) return false;
    if (resSem && c.semester !== parseInt(resSem, 10)) return false;
    return true;
  });

  const formatCourseTermBadge = (course) => {
    if (course.educationLevel === 'grade_9_10' || course.academicYear === 9 || course.academicYear === 10) {
      return `Grade ${course.academicYear}, Sem ${course.semester}`;
    }
    if (course.educationLevel === 'remedial') {
      return `Remedial, Sem ${course.semester}`;
    }
    if (course.educationLevel === 'freshman') {
      return `Freshman, Sem ${course.semester}`;
    }
    return `Year ${course.academicYear}, Sem ${course.semester}`;
  };

  const videoTutorials = resources.filter(
    (r) =>
      r.documentType === 'video_tutorial' ||
      r.fileFormat === 'youtube' ||
      r.fileFormat === 'video' ||
      Boolean(r.videoUrl)
  );

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {actionMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border text-xs font-semibold animate-fade-in ${
            actionMessage.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/50 shadow-emerald-900/30'
              : 'bg-rose-950/90 text-rose-300 border-rose-500/50 shadow-rose-900/30'
          }`}
        >
          {actionMessage.type === 'success' ? (
            <Check className="h-4 w-4 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-400" />
          )}
          <span>{actionMessage.text}</span>
          <button
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-white ml-2 text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900/40 via-slate-900 to-indigo-900/40 border border-emerald-500/20 p-6">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium mb-3">
            <GraduationCap className="h-4 w-4" />
            Education Center & Academic Resource Hub
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">
            Ethiopian Education & Academic Hub
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Full administrative management & student portal: Grade 9-10 (Secondary), Remedial Program, Freshman Common Courses, and 4-year University Computer Science curricula with official documents, video tutorials, practice exams, worked projects, and grounded AI tutoring.
          </p>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto">
        {[
          { id: 'universities', name: '🏛️ Universities & Curricula' },
          { id: 'resources', name: '📖 Verified Documents' },
          { id: 'videos', name: '🎥 Video Tutorials' },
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

      {/* ------------------------------------------------------------- */}
      {/* Sub-Tab 1: Universities & Courses */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'universities' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Universities list */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="font-semibold text-white text-sm flex items-center justify-between">
              <span>Verified Universities</span>
              <span className="text-[11px] font-mono text-emerald-400">
                {universities.length} Active
              </span>
            </h3>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                  {curriculumLevel === 'grade_9_10'
                    ? 'Secondary School (Grade 9-10) Curriculum'
                    : curriculumLevel === 'remedial'
                    ? 'University Remedial Program Curriculum'
                    : curriculumLevel === 'freshman'
                    ? 'University Freshman Common Curriculum'
                    : `${selectedUni?.name || 'Ethiopian Education'} — Curriculum`}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Grade 9-10, Remedial, Freshman & Harmonized 4-Year University Curricula
                </p>
              </div>

              {/* Add Course Button for Admins */}
              <button
                onClick={() => handleOpenCourseModal('create')}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="h-3.5 w-3.5" />
                Add New Course
              </button>
            </div>

            {/* Class / Education Level Track Selector */}
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Class / Track:</span>
              {[
                { id: '', label: 'All Classes' },
                { id: 'grade_9_10', label: '🏫 Grade 9-10' },
                { id: 'remedial', label: '📘 Remedial' },
                { id: 'freshman', label: '🎓 Freshman' },
                { id: 'university', label: '🏛️ University CS' },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  onClick={() => {
                    setShowOfflineOnly(false);
                    setCurriculumLevel(lvl.id);
                    setCurriculumYear('');
                    setCurriculumSem('');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    !showOfflineOnly && curriculumLevel === lvl.id
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
              <button
                onClick={() => setShowOfflineOnly((prev) => !prev)}
                className={`ml-auto px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                  showOfflineOnly
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                    : 'bg-slate-900 text-emerald-400 border-emerald-500/30 hover:bg-slate-800'
                }`}
              >
                💾 Offline Saved ({Object.keys(offlineCourses).length})
              </button>
            </div>

            {/* Year & Semester Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">
                {curriculumLevel === 'grade_9_10' ? 'Grade:' : 'Year / Grade:'}
              </span>
              {(curriculumLevel === 'grade_9_10'
                ? ['', '9', '10']
                : curriculumLevel === 'remedial' || curriculumLevel === 'freshman'
                ? ['', '1']
                : ['', '1', '2', '3', '4']
              ).map((yr) => (
                <button
                  key={yr}
                  onClick={() => setCurriculumYear(yr)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    curriculumYear === yr
                      ? 'bg-emerald-600 text-white font-bold shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {yr === '' ? 'All' : yr === '9' || yr === '10' ? `Grade ${yr}` : `Year ${yr}`}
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
                    className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                      selectedCourse?._id === course._id
                        ? 'bg-indigo-500/10 border-indigo-500/50 text-white'
                        : 'bg-slate-800/40 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs font-bold text-indigo-400">
                          {course.courseCode}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full text-slate-300">
                            {formatCourseTermBadge(course)}
                          </span>
                        </div>
                      </div>
                      <div className="font-semibold text-xs text-slate-100">{course.title}</div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        {course.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedCourse(course);
                            setActiveUnitIdx(0);
                            setLessonModalCourse(course);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        >
                          <BookOpen className="h-3 w-3" />
                          Lessons {course.units?.length ? `(${course.units.length})` : ''}
                        </button>
                        {offlineCourses[course._id] && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                            💾 Offline
                          </span>
                        )}
                      </div>

                      {/* Admin Controls */}
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenCourseModal('edit', course)}
                          title="Edit Course"
                          className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-emerald-400 transition-colors"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCourse(course._id, course.courseCode)}
                          title="Delete Course"
                          className="p-1 rounded hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* Sub-Tab 2: Verified Learning Documents & Resources */}
      {/* ------------------------------------------------------------- */}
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
                Official lecture notes, handouts, lab manuals, and exam preparation documents from Ethiopian universities & verified channels.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setUploadTab('document');
                  setUploadError('');
                  setShowUploadModal(true);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/30"
              >
                <Upload className="h-4 w-4" />
                Upload Material
              </button>
            </div>
          </div>

          {/* Cascading Filter Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Education Class / Track Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  1. Class / Level
                </label>
                <select
                  value={resLevel}
                  onChange={(e) => {
                    setResLevel(e.target.value);
                    setResYear('');
                    setSelectedResCourse('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">🎯 All Classes</option>
                  <option value="grade_9_10">🏫 Grade 9-10</option>
                  <option value="remedial">📘 Remedial</option>
                  <option value="freshman">🎓 Freshman</option>
                  <option value="university">🏛️ University CS</option>
                </select>
              </div>

              {/* University Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  2. Institution
                </label>
                <select
                  value={selectedResUni}
                  onChange={(e) => {
                    setSelectedResUni(e.target.value);
                    setSelectedResCourse('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">🏛️ All Institutions</option>
                  {universities.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.shortCode} — {u.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year / Grade Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  3. Grade / Year
                </label>
                <select
                  value={resYear}
                  onChange={(e) => {
                    setResYear(e.target.value);
                    setSelectedResCourse('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">📅 All Grades & Years</option>
                  <option value="9">🏫 Grade 9</option>
                  <option value="10">🏫 Grade 10</option>
                  <option value="1">1️⃣ Year 1 (Freshman / Remedial)</option>
                  <option value="2">2️⃣ Year 2 (Sophomore)</option>
                  <option value="3">3️⃣ Year 3 (Junior)</option>
                  <option value="4">4️⃣ Year 4 (Senior)</option>
                </select>
              </div>

              {/* Semester Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  4. Semester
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

              {/* Course Filter */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  5. Subject ({filteredResCourses.length} available)
                </label>
                <select
                  value={selectedResCourse}
                  onChange={(e) => setSelectedResCourse(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">📚 All Subjects</option>
                  {filteredResCourses.map((c) => (
                    <option key={c._id} value={c._id}>
                      [{c.courseCode}] {c.title} ({formatCourseTermBadge(c)})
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
                  { id: '', label: 'All' },
                  { id: 'pdf', label: '📄 PDF' },
                  { id: 'ppt', label: '📊 PPT' },
                  { id: 'doc', label: '📝 DOC' },
                  { id: 'video', label: '🎥 Video' },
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
                  <option value="course_outline">📜 Course Outlines</option>
                  <option value="lab_manual">🧪 Lab Manuals</option>
                  <option value="exam_prep">📝 Exam Preparation & Past Exams</option>
                  <option value="past_exam">📄 Past Exam Papers</option>
                  <option value="video_tutorial">🎥 Video Tutorials</option>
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
                No learning materials matching this filter. Click "Upload Material" to contribute files or links.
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
                      <button
                        onClick={() => handleToggleVerify(res._id, res.verificationStatus)}
                        title="Click to toggle status"
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border transition-all ${
                          res.verificationStatus === 'verified'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                        }`}
                      >
                        {res.verificationStatus === 'verified' ? '✅ Verified' : '⏳ Pending'}
                      </button>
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
                    <div className="flex items-center gap-1">
                      {/* Admin Edit & Delete buttons */}
                      <button
                        onClick={() => handleOpenEditResource(res)}
                        title="Edit Resource"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 transition-colors"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteResource(res._id, res.title)}
                        title="Delete Resource"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Download or Watch Action */}
                    {res.documentType === 'video_tutorial' || res.videoUrl ? (
                      <button
                        onClick={() => setActiveVideo(res)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-indigo-600/30"
                      >
                        <Play className="h-3.5 w-3.5" /> Watch Video
                      </button>
                    ) : (
                      <a
                        href={`/api/education/resources/download/${res._id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-all text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-emerald-600/30"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* Sub-Tab 3: Video Tutorials & Video Lectures */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'videos' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Video className="h-4 w-4 text-rose-400" />
                Computer Science Video Tutorials & Lectures
              </h3>
              <p className="text-xs text-slate-400">
                In-depth video tutorials, YouTube walk-throughs, and recorded lab explanations across algorithms, systems, databases, and AI.
              </p>
            </div>

            <button
              onClick={() => {
                setUploadTab('video');
                setUploadError('');
                setShowUploadModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-rose-600/20 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              Add Video Tutorial
            </button>
          </div>

          {/* Videos Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {videoTutorials.length === 0 ? (
              <div className="col-span-3 text-center py-16 bg-slate-900/60 rounded-2xl border border-slate-800 text-slate-400 text-xs space-y-2">
                <Video className="h-8 w-8 text-slate-600 mx-auto mb-2" />
                <div className="font-bold text-slate-300">No video tutorials uploaded yet.</div>
                <p className="text-slate-500 max-w-sm mx-auto">
                  Click "Add Video Tutorial" to add a YouTube tutorial link or upload an MP4 lecture video.
                </p>
              </div>
            ) : (
              videoTutorials.map((vid) => {
                const ytId = getYouTubeId(vid.videoUrl || vid.fileUrl);
                return (
                  <div
                    key={vid._id}
                    className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all shadow-md group flex flex-col justify-between"
                  >
                    <div>
                      {/* Video Thumbnail */}
                      <div
                        onClick={() => setActiveVideo(vid)}
                        className="relative h-44 bg-slate-950 flex items-center justify-center cursor-pointer overflow-hidden group/thumb"
                      >
                        {ytId ? (
                          <img
                            src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                            alt={vid.title}
                            className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-indigo-950 to-slate-950 flex items-center justify-center">
                            <Video className="h-12 w-12 text-indigo-400 opacity-60" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover/thumb:bg-black/20 transition-colors">
                          <div className="h-12 w-12 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg group-hover/thumb:scale-110 transition-transform">
                            <Play className="h-5 w-5 fill-white ml-0.5" />
                          </div>
                        </div>

                        {vid.durationMinutes > 0 && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white">
                            ⏱️ {vid.durationMinutes} mins
                          </span>
                        )}
                      </div>

                      {/* Video Details */}
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 uppercase font-bold">
                            {vid.course?.courseCode || 'CS'}
                          </span>
                          {vid.instructorName && (
                            <span className="text-[10px] text-slate-400 truncate max-w-[150px]">
                              👨‍🏫 {vid.instructorName}
                            </span>
                          )}
                        </div>

                        <h4
                          onClick={() => setActiveVideo(vid)}
                          className="font-bold text-xs text-white group-hover:text-rose-400 transition-colors cursor-pointer line-clamp-2"
                        >
                          {vid.title}
                        </h4>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{vid.description}</p>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="p-4 pt-2 border-t border-slate-800/80 flex items-center justify-between">
                      <button
                        onClick={() => setActiveVideo(vid)}
                        className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1"
                      >
                        <Play className="h-3 w-3 fill-rose-400" /> Watch Now
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEditResource(vid)}
                          title="Edit Video"
                          className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-emerald-400"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteResource(vid._id, vid.title)}
                          title="Delete Video"
                          className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* Sub-Tab 4: Examination & Assessment Center */}
      {/* ------------------------------------------------------------- */}
      {activeSubTab === 'assessments' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                Examinations, Past Papers & Practice Assessments
              </h3>
              <p className="text-xs text-slate-400">
                Self-evaluation quizzes, midterm preparation, past exam archives, and exit-exam style practice questions with protected answer keys.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => {
                  setUploadTab('exam');
                  setUploadError('');
                  setShowUploadModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-all shadow-sm"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                Upload Exam Paper
              </button>

              <button
                onClick={() => handleOpenExamModal('create')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-amber-600/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Interactive Exam
              </button>
            </div>
          </div>

          {!activeQuiz && (
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">Filter by Class:</span>
              {[
                { id: '', label: 'All Exams' },
                { id: 'grade_9_10', label: '🏫 Grade 9-10' },
                { id: 'remedial', label: '📘 Remedial' },
                { id: 'freshman', label: '🎓 Freshman' },
                { id: 'university', label: '🏛️ University CS' },
                ...(selectedCourse ? [{ id: 'selected', label: `📌 ${selectedCourse.courseCode}` }] : []),
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setAssessmentLevel(opt.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    assessmentLevel === opt.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {!activeQuiz ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assessments.length === 0 ? (
                <div className="col-span-3 text-center py-12 bg-slate-900/60 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                  No practice assessments registered for this subject yet. Click "Create Interactive Exam" to build an exam or upload a past paper.
                </div>
              ) : (
                assessments.map((a) => (
                  <div
                    key={a._id}
                    className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono uppercase bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">
                          {a.assessmentType}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-400">
                            ⏱️ {a.timeLimitMinutes} mins
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-[10px] font-mono text-emerald-400">
                            {a.questionCount || 0} Qs
                          </span>
                        </div>
                      </div>
                      <div className="font-semibold text-sm text-white mb-1">{a.title}</div>
                      <p className="text-xs text-slate-400 line-clamp-2">{a.instructions}</p>
                      <div className="mt-2 text-[11px] text-slate-500">
                        Difficulty: <span className="text-slate-300 font-medium capitalize">{a.difficulty}</span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      <button
                        onClick={() => handleStartPractice(a._id)}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium text-xs transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5"
                      >
                        <Play className="h-3 w-3 fill-white" /> Start Practice Assessment
                      </button>

                      {/* Admin Inspection, Edit, Delete */}
                      <div className="flex items-center justify-between pt-1">
                        <button
                          onClick={() => handleInspectExam(a._id)}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium"
                        >
                          <Eye className="h-3 w-3" /> Inspect Questions & Answers
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenExamModal('edit', a)}
                            title="Edit Exam"
                            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-emerald-400"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteExam(a._id, a.title)}
                            title="Delete Exam"
                            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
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
                    Status:{' '}
                    <span className="font-bold text-emerald-400">
                      {quizResult.passed ? 'PASSED ✅' : 'NEEDS IMPROVEMENT 🔄'}
                    </span>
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

      {/* ------------------------------------------------------------- */}
      {/* Sub-Tab 5: Worked Projects */}
      {/* ------------------------------------------------------------- */}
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

      {/* ------------------------------------------------------------- */}
      {/* Sub-Tab 6: Grounded AI CS Tutor */}
      {/* ------------------------------------------------------------- */}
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
                  <>
                    {' '}
                    • <span className="text-indigo-400">{selectedCourse.title}</span>
                  </>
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
                        <li key={sIdx}>
                          {s.title} ({s.verificationStatus})
                        </li>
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

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: Course Add / Edit Modal */}
      {/* ------------------------------------------------------------- */}
      {showCourseModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-400" />
                {showCourseModal === 'edit' ? 'Edit Course Curriculum' : 'Add New Course Curriculum'}
              </h3>
              <button
                onClick={() => setShowCourseModal(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {courseError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                ⚠️ {courseError}
              </div>
            )}

            <form onSubmit={handleSaveCourse} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Course Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={courseForm.title}
                    onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                    placeholder="e.g. Object-Oriented Programming"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Code <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={courseForm.courseCode}
                    onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })}
                    placeholder="CoSc2021"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 font-mono uppercase placeholder-slate-500 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Institution & Education Class Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Institution / University <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={courseForm.universityId}
                    onChange={(e) => setCourseForm({ ...courseForm, universityId: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                  >
                    {universities.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.shortCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Class / Education Level <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={courseForm.educationLevel || 'university'}
                    onChange={(e) => {
                      const nextLevel = e.target.value;
                      setCourseForm({
                        ...courseForm,
                        educationLevel: nextLevel,
                        academicYear:
                          nextLevel === 'grade_9_10'
                            ? 9
                            : nextLevel === 'remedial' || nextLevel === 'freshman'
                            ? 1
                            : courseForm.academicYear > 5
                            ? 1
                            : courseForm.academicYear,
                      });
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                  >
                    <option value="grade_9_10">🏫 Grade 9-10 (Secondary)</option>
                    <option value="remedial">📘 Remedial Program</option>
                    <option value="freshman">🎓 Freshman Program</option>
                    <option value="university">🏛️ University Degree (CS)</option>
                  </select>
                </div>
              </div>

              {/* Year / Grade, Semester, Credits, ECTS Grid */}
              <div className="grid grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {courseForm.educationLevel === 'grade_9_10' ? 'Grade' : 'Year'}
                  </label>
                  <select
                    value={courseForm.academicYear}
                    onChange={(e) => setCourseForm({ ...courseForm, academicYear: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-200"
                  >
                    {courseForm.educationLevel === 'grade_9_10'
                      ? [9, 10].map((g) => (
                          <option key={g} value={g}>
                            Grade {g}
                          </option>
                        ))
                      : courseForm.educationLevel === 'remedial' || courseForm.educationLevel === 'freshman'
                      ? [1].map((y) => (
                          <option key={y} value={y}>
                            {courseForm.educationLevel === 'remedial' ? 'Remedial' : 'Freshman'}
                          </option>
                        ))
                      : [1, 2, 3, 4].map((y) => (
                          <option key={y} value={y}>
                            Year {y}
                          </option>
                        ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Semester</label>
                  <select
                    value={courseForm.semester}
                    onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-200"
                  >
                    {[1, 2].map((s) => (
                      <option key={s} value={s}>
                        Sem {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={courseForm.creditHours}
                    onChange={(e) => setCourseForm({ ...courseForm, creditHours: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">ECTS</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={courseForm.ects}
                    onChange={(e) => setCourseForm({ ...courseForm, ects: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Course Description / Scope
                </label>
                <textarea
                  rows={2}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Overview of course topics, theoretical concepts, and lab goals..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Prerequisites & Objectives */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Prerequisites (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={courseForm.prerequisites}
                    onChange={(e) => setCourseForm({ ...courseForm, prerequisites: e.target.value })}
                    placeholder="CoSc1012, Math1011"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Source / Outlines URL
                  </label>
                  <input
                    type="url"
                    value={courseForm.sourceUrl}
                    onChange={(e) => setCourseForm({ ...courseForm, sourceUrl: e.target.value })}
                    placeholder="https://www.aau.edu.et"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  rows={3}
                  value={courseForm.learningObjectives}
                  onChange={(e) => setCourseForm({ ...courseForm, learningObjectives: e.target.value })}
                  placeholder="Master pointer arithmetic and dynamic memory allocation&#10;Implement balanced BSTs and graphs&#10;Analyze asymptotic time and space complexity"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={courseSaving}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/30 disabled:opacity-50"
                >
                  {courseSaving ? 'Saving...' : showCourseModal === 'edit' ? 'Update Course' : 'Create Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: Universal Upload Modal (Documents, Videos, Exam Papers) */}
      {/* ------------------------------------------------------------- */}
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

            {/* Upload Category Selector Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setUploadTab('document')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  uploadTab === 'document'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📄 Document
              </button>
              <button
                type="button"
                onClick={() => setUploadTab('video')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  uploadTab === 'video'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🎥 Video Tutorial
              </button>
              <button
                type="button"
                onClick={() => setUploadTab('exam')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  uploadTab === 'exam'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📝 Past Exam Paper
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

              {/* Title */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {uploadTab === 'video'
                    ? 'Video Tutorial Title'
                    : uploadTab === 'exam'
                    ? 'Exam Paper Title'
                    : 'Document Title'}{' '}
                  <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder={
                    uploadTab === 'video'
                      ? 'e.g. Dijkstra Algorithm Full Walkthrough with Code'
                      : uploadTab === 'exam'
                      ? 'e.g. AAU 2023 Midterm Examination: Data Structures (with Key)'
                      : 'e.g. AAU Data Structures Lecture Notes: Binary Trees'
                  }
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
                  placeholder="Summary of lecture contents, questions covered, or video chapters..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* VIDEO SPECIFIC FIELDS */}
              {uploadTab === 'video' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      YouTube Link or Direct Video URL <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="url"
                      required
                      value={uploadVideoUrl}
                      onChange={(e) => setUploadVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Instructor / Channel Name
                      </label>
                      <input
                        type="text"
                        value={uploadInstructor}
                        onChange={(e) => setUploadInstructor(e.target.value)}
                        placeholder="e.g. Dr. Abebe / FreeCodeCamp"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Duration (Minutes)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={uploadDuration}
                        onChange={(e) => setUploadDuration(e.target.value)}
                        placeholder="e.g. 45"
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* DOCUMENT / EXAM SPECIFIC FIELDS */
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Category
                      </label>
                      <select
                        value={uploadDocType}
                        onChange={(e) => setUploadDocType(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-emerald-500"
                      >
                        <option value="lecture_notes">📖 Lecture Notes</option>
                        <option value="student_handout">📑 Student Handout</option>
                        <option value="course_outline">📜 Course Outline</option>
                        <option value="reference_material">📚 Reference Book</option>
                        <option value="exam_prep">📝 Exam Preparation / Archive</option>
                        <option value="past_exam">📄 Past Exam Paper</option>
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
                        <option value="official_university">🏛️ Official University</option>
                        <option value="telegram_channel">📢 Telegram Community Channel</option>
                        <option value="admin_uploaded">👤 Lecturer / Admin Contributed</option>
                        <option value="ai_generated">🤖 AI Study Guide</option>
                      </select>
                    </div>
                  </div>

                  {/* File Attachment */}
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Attach Document File{' '}
                      <span className="text-slate-500 font-normal">
                        (.pdf, .docx, .pptx, .txt, .zip - max 100MB)
                      </span>
                    </label>
                    <div className="border border-dashed border-slate-700 rounded-xl p-3 text-center bg-slate-800/40 hover:bg-slate-800/60 transition-colors">
                      <input
                        type="file"
                        accept=".pdf,.docx,.doc,.pptx,.ppt,.txt,.zip,.png,.jpg,.jpeg"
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

                  {/* OR External Document Link */}
                  <div>
                    <div className="text-center my-1 text-[10px] text-slate-500 uppercase font-semibold">
                      — or enter direct online document URL —
                    </div>
                    <input
                      type="url"
                      value={uploadFileUrl}
                      onChange={(e) => setUploadFileUrl(e.target.value)}
                      placeholder="https://... (Direct PDF / Google Drive link)"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                    />
                  </div>
                </>
              )}

              {/* Source Link */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Telegram Group / Channel Link or Source URL
                </label>
                <input
                  type="text"
                  value={uploadSourceUrl}
                  onChange={(e) => setUploadSourceUrl(e.target.value)}
                  placeholder="https://t.me/ethio_computer_science"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              {/* Submit Buttons */}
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
                  {isUploading ? 'Uploading & Processing...' : 'Upload & Publish Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: Edit Existing Resource Modal */}
      {/* ------------------------------------------------------------- */}
      {editResourceModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit className="h-4 w-4 text-emerald-400" />
                Edit Resource Details
              </h3>
              <button
                onClick={() => setEditResourceModal(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {editResourceError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                ⚠️ {editResourceError}
              </div>
            )}

            <form onSubmit={handleUpdateResourceSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editResourceForm.title}
                  onChange={(e) => setEditResourceForm({ ...editResourceForm, title: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editResourceForm.description}
                  onChange={(e) =>
                    setEditResourceForm({ ...editResourceForm, description: e.target.value })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={editResourceForm.documentType}
                    onChange={(e) =>
                      setEditResourceForm({ ...editResourceForm, documentType: e.target.value })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="lecture_notes">📖 Lecture Notes</option>
                    <option value="student_handout">📑 Student Handout</option>
                    <option value="course_outline">📜 Course Outline</option>
                    <option value="lab_manual">🧪 Lab Manual</option>
                    <option value="exam_prep">📝 Exam Preparation</option>
                    <option value="past_exam">📄 Past Exam Paper</option>
                    <option value="video_tutorial">🎥 Video Tutorial</option>
                    <option value="reference_material">📚 Reference Book</option>
                    <option value="project_guide">💻 Project Guide</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Status</label>
                  <select
                    value={editResourceForm.verificationStatus}
                    onChange={(e) =>
                      setEditResourceForm({
                        ...editResourceForm,
                        verificationStatus: e.target.value,
                      })
                    }
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="verified">✅ Verified</option>
                    <option value="pending_review">⏳ Pending Review</option>
                    <option value="rejected">❌ Rejected</option>
                  </select>
                </div>
              </div>

              {/* Video URL or Instructor (if video) */}
              {(editResourceForm.documentType === 'video_tutorial' || editResourceForm.videoUrl) && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Video / YouTube URL
                    </label>
                    <input
                      type="url"
                      value={editResourceForm.videoUrl}
                      onChange={(e) =>
                        setEditResourceForm({ ...editResourceForm, videoUrl: e.target.value })
                      }
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Instructor Name
                    </label>
                    <input
                      type="text"
                      value={editResourceForm.instructorName}
                      onChange={(e) =>
                        setEditResourceForm({ ...editResourceForm, instructorName: e.target.value })
                      }
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Source Document / Provenance</label>
                <input
                  type="text"
                  value={editResourceForm.sourceDocument}
                  onChange={(e) =>
                    setEditResourceForm({ ...editResourceForm, sourceDocument: e.target.value })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Source / Channel URL</label>
                <input
                  type="text"
                  value={editResourceForm.sourceUrl}
                  onChange={(e) =>
                    setEditResourceForm({ ...editResourceForm, sourceUrl: e.target.value })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditResourceModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEditingResource}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/30 disabled:opacity-50"
                >
                  {isEditingResource ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 4: Video Player Modal */}
      {/* ------------------------------------------------------------- */}
      {activeVideo && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-3xl w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden relative space-y-4 my-8">
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <Play className="h-4 w-4 text-rose-500 fill-rose-500" />
                  {activeVideo.title}
                </h3>
                {activeVideo.instructorName && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Instructor: {activeVideo.instructorName}
                  </p>
                )}
              </div>
              <button
                onClick={() => setActiveVideo(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Video Viewport */}
            <div className="p-4 pt-0">
              {getYouTubeId(activeVideo.videoUrl || activeVideo.fileUrl) ? (
                <div className="relative aspect-video rounded-xl overflow-hidden bg-black shadow-lg">
                  <iframe
                    src={`https://www.youtube.com/embed/${getYouTubeId(
                      activeVideo.videoUrl || activeVideo.fileUrl
                    )}?autoplay=1`}
                    title={activeVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="rounded-xl overflow-hidden bg-black shadow-lg">
                  <video
                    src={activeVideo.videoUrl || activeVideo.fileUrl}
                    controls
                    autoPlay
                    className="w-full max-h-[500px]"
                  />
                </div>
              )}

              <p className="text-xs text-slate-300 mt-3">{activeVideo.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 5: Interactive Exam Add / Edit Modal */}
      {/* ------------------------------------------------------------- */}
      {showExamModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                {showExamModal === 'edit' ? 'Edit Exam / Assessment' : 'Create Interactive Assessment'}
              </h3>
              <button
                onClick={() => setShowExamModal(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {examError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                ⚠️ {examError}
              </div>
            )}

            <form onSubmit={handleSaveExam} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Target Course <span className="text-rose-400">*</span>
                </label>
                <select
                  value={examForm.courseId}
                  onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
                >
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      [{c.courseCode}] {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Exam / Quiz Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={examForm.title}
                  onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                  placeholder="e.g. Data Structures Midterm Exam (2024)"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Type</label>
                  <select
                    value={examForm.assessmentType}
                    onChange={(e) => setExamForm({ ...examForm, assessmentType: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-200"
                  >
                    <option value="quiz">Quiz</option>
                    <option value="midterm">Midterm</option>
                    <option value="final">Final Exam</option>
                    <option value="exit_exam">Exit Exam</option>
                    <option value="mock_exam">Mock Exam</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Time (Mins)</label>
                  <input
                    type="number"
                    min="5"
                    value={examForm.timeLimitMinutes}
                    onChange={(e) => setExamForm({ ...examForm, timeLimitMinutes: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Difficulty</label>
                  <select
                    value={examForm.difficulty}
                    onChange={(e) => setExamForm({ ...examForm, difficulty: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-2 text-xs text-slate-200"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Instructions</label>
                <textarea
                  rows={2}
                  value={examForm.instructions}
                  onChange={(e) => setExamForm({ ...examForm, instructions: e.target.value })}
                  placeholder="Instructions for students taking this exam..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowExamModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={examSaving}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-md shadow-amber-600/30 disabled:opacity-50"
                >
                  {examSaving ? 'Saving...' : showExamModal === 'edit' ? 'Update Exam' : 'Create Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 6: Inspect Exam & Answers (Admin Answer Key & Questions) */}
      {/* ------------------------------------------------------------- */}
      {inspectExam && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  {inspectExam.assessment.title} — Protected Key & Questions
                </h3>
                <span className="text-[11px] text-slate-400">
                  {inspectExam.questions.length} Questions Registered • Time: {inspectExam.assessment.timeLimitMinutes}m
                </span>
              </div>
              <button
                onClick={() => setInspectExam(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {/* Questions List */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {inspectExam.questions.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs">
                  No questions added to this exam yet. Click "Add Question" below.
                </div>
              ) : (
                inspectExam.questions.map((q, idx) => (
                  <div key={q._id} className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-xs text-white">
                        <span className="text-amber-400 mr-1.5 font-mono">Q{idx + 1}.</span>
                        {q.questionText}
                      </div>
                      <button
                        onClick={() => handleDeleteQuestion(inspectExam.assessment._id, q._id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        title="Delete Question"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {q.options?.map((opt) => (
                        <div
                          key={opt.optionId}
                          className={`p-2 rounded-lg text-xs flex items-center justify-between border ${
                            opt.isCorrect
                              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 font-bold'
                              : 'bg-slate-900/60 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span>
                            <span className="font-mono text-slate-400 mr-2">{opt.optionId}.</span>
                            {opt.text}
                          </span>
                          {opt.isCorrect && (
                            <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded">
                              CORRECT KEY
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {q.generalExplanation && (
                      <p className="text-[11px] text-slate-400 italic bg-slate-900/40 p-2 rounded-lg border border-slate-800/60">
                        💡 <span className="font-semibold text-slate-300">Explanation:</span> {q.generalExplanation}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowAddQuestionModal(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Question
              </button>

              <button
                type="button"
                onClick={() => setInspectExam(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 7: Add Question Modal */}
      {/* ------------------------------------------------------------- */}
      {showAddQuestionModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-emerald-400" />
                Add Question to Exam
              </h3>
              <button
                onClick={() => setShowAddQuestionModal(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddQuestionSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Question Text <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={questionForm.questionText}
                  onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                  placeholder="e.g. What is the average time complexity of searching in a Balanced Binary Search Tree?"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              {/* Options A, B, C, D */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  Multiple Choice Options (Select radio for correct answer)
                </label>
                {questionForm.options.map((opt, idx) => (
                  <div key={opt.optionId} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={opt.isCorrect}
                      onChange={() => {
                        const newOpts = questionForm.options.map((o, oIdx) => ({
                          ...o,
                          isCorrect: oIdx === idx,
                        }));
                        setQuestionForm({ ...questionForm, options: newOpts });
                      }}
                      className="cursor-pointer"
                    />
                    <span className="font-mono text-xs text-slate-400 w-4">{opt.optionId}.</span>
                    <input
                      type="text"
                      required
                      value={opt.text}
                      onChange={(e) => {
                        const newOpts = [...questionForm.options];
                        newOpts[idx].text = e.target.value;
                        setQuestionForm({ ...questionForm, options: newOpts });
                      }}
                      placeholder={`Option ${opt.optionId} text`}
                      className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Answer Explanation
                </label>
                <input
                  type="text"
                  value={questionForm.generalExplanation}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, generalExplanation: e.target.value })
                  }
                  placeholder="Explain why this answer is correct..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddQuestionModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingQuestion}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-600/30 disabled:opacity-50"
                >
                  {isAddingQuestion ? 'Saving Question...' : 'Save Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 7: Low-Data Unit Lessons & Whiteboard Reader (Bedo Style) */}
      {/* ------------------------------------------------------------- */}
      {lessonModalCourse && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="max-w-3xl w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 relative space-y-4 my-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                    {lessonModalCourse.courseCode}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {formatCourseTermBadge(lessonModalCourse)}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    ⚡ Low-Data Mode
                  </span>
                </div>
                <h3 className="font-bold text-base text-white mt-1.5">
                  {lessonModalCourse.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleOfflineCourse(lessonModalCourse)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    offlineCourses[lessonModalCourse._id]
                      ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {offlineCourses[lessonModalCourse._id] ? '✅ Saved Offline' : '💾 Save Offline'}
                </button>
                <button
                  onClick={() => setLessonModalCourse(null)}
                  className="text-slate-400 hover:text-white text-sm px-2"
                >
                  ✕
                </button>
              </div>
            </div>

            {Array.isArray(lessonModalCourse.units) && lessonModalCourse.units.length > 0 ? (
              <>
                {/* Unit Pills */}
                <div className="flex flex-wrap gap-2">
                  {lessonModalCourse.units.map((u, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveUnitIdx(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        activeUnitIdx === idx
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Unit {u.unitNumber || idx + 1}: {u.title}
                    </button>
                  ))}
                </div>

                {/* Active Unit Whiteboard Content */}
                {(() => {
                  const unit = lessonModalCourse.units[activeUnitIdx] || lessonModalCourse.units[0];
                  return (
                    <div className="space-y-4 bg-slate-950/70 border border-slate-800 rounded-2xl p-5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm text-emerald-300">
                          📘 Unit {unit.unitNumber || activeUnitIdx + 1}: {unit.title}
                        </h4>
                        <span className="text-[11px] font-mono text-slate-400">
                          ⏱️ ~{unit.estimatedMinutes || 20} mins
                        </span>
                      </div>

                      {unit.summary && (
                        <p className="text-xs text-slate-200 leading-relaxed">{unit.summary}</p>
                      )}

                      {unit.keyConcepts?.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                            Key Concepts & Formulas
                          </div>
                          <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                            {unit.keyConcepts.map((kc, kIdx) => (
                              <li key={kIdx}>{kc}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {unit.workedExample && (
                        <div>
                          <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider mb-1.5">
                            🖍️ Digital Whiteboard Worked Example
                          </div>
                          <pre className="p-4 rounded-xl bg-slate-900 border border-amber-500/20 text-xs font-mono text-emerald-200 whitespace-pre-wrap leading-relaxed">
                            {unit.workedExample}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs text-slate-300">
                <p>{lessonModalCourse.description || 'Curriculum syllabus & learning objectives:'}</p>
                {lessonModalCourse.learningObjectives?.length > 0 && (
                  <ul className="list-disc list-inside space-y-1 text-slate-400">
                    {lessonModalCourse.learningObjectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Quick Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourse(lessonModalCourse);
                    setAssessmentLevel('selected');
                    setLessonModalCourse(null);
                    setActiveSubTab('assessments');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/30 text-xs font-semibold"
                >
                  📝 Practice Quiz
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedResCourse(lessonModalCourse._id);
                    setLessonModalCourse(null);
                    setActiveSubTab('resources');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold"
                >
                  📄 Study Documents
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourse(lessonModalCourse);
                    setLessonModalCourse(null);
                    setActiveSubTab('tutor');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold"
                >
                  🤖 Ask AI Tutor
                </button>
              </div>
              <button
                type="button"
                onClick={() => setLessonModalCourse(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EducationCenter;

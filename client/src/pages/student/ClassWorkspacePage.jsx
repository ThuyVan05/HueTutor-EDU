import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wallet,
  Star,
  PlusCircle,
  Lock,
  Save,
  Flag,
  BookOpenCheck,
  GraduationCap,
  Check,
  Play,
  X,
  Calendar,
  CalendarClock,
  CalendarOff,
  CalendarCheck2,
  Award,
  History,
  XCircle,
  MapPin,
  Phone,
  School,
  Target,
  ShieldCheck,
  MessageCircle,
  Pencil,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import VerifiedBadge from '../../components/VerifiedBadge';
import {
  formatCurrencyVND,
  formatDateVN,
  DAYS_OF_WEEK,
  SHIFTS,
  SHIFT_SORT_ORDER,
} from '../../constants/hueData';

function sortSchedules(list = []) {
  if (!Array.isArray(list)) return [];
  return [...list].sort(
    (a, b) =>
      Number(a.day_of_week) - Number(b.day_of_week) ||
      (SHIFT_SORT_ORDER[a.shift] || 9) - (SHIFT_SORT_ORDER[b.shift] || 9)
  );
}

function getSlotInfo(slot) {
  const dayObj = DAYS_OF_WEEK.find((d) => d.value === Number(slot.day_of_week));
  const shiftObj = SHIFTS.find((s) => s.value === slot.shift);
  return {
    dayLabel: dayObj?.label || `Thứ ${slot.day_of_week}`,
    dayShort: dayObj?.short || `T${slot.day_of_week}`,
    shiftLabel: shiftObj?.label || slot.shift,
    shiftTime: shiftObj?.time || '',
  };
}

function toLocalDateKey(dateInput) {
  if (!dateInput) return '';
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return dateInput.trim();
  }
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDayOfWeekFromDateKey(dateKey) {
  if (!dateKey) return null;
  const d = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const jsDay = d.getDay();
  return jsDay === 0 ? 8 : jsDay + 1;
}

function getNextDateForDayOfWeek(targetDay) {
  // Quy ước: Thứ 2 = 2 ... Thứ 7 = 7, Chủ nhật = 8 (hoặc 0)
  const normalizedTarget = Number(targetDay) === 0 ? 8 : Number(targetDay);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const currentDay = today.getDay() === 0 ? 8 : today.getDay() + 1;
  let diff = normalizedTarget - currentDay;
  if (diff < 0) diff += 7; // Nếu thứ đó trong tuần đã qua thì tự động lấy thứ đó của tuần kế tiếp
  const resultDate = new Date(today);
  resultDate.setDate(today.getDate() + diff);
  return resultDate;
}

function getUpcomingDatesForDayOfWeek(dayOfWeek, count = 3) {
  const firstDate = getNextDateForDayOfWeek(dayOfWeek);
  const dates = [];
  for (let i = 0; i < count; i += 1) {
    const nextDate = new Date(firstDate);
    nextDate.setDate(firstDate.getDate() + i * 7);
    dates.push(toLocalDateKey(nextDate));
  }
  return dates;
}

export default function ClassWorkspacePage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [classData, setClassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('learning_path');

  // AI Gợi ý kế hoạch buổi học tiếp theo & Tự thêm kế hoạch buổi học
  const [sessionPlanOpen, setSessionPlanOpen] = useState(false);
  const [suggestingPlan, setSuggestingPlan] = useState(false);
  const [savingSessionPlan, setSavingSessionPlan] = useState(false);
  const [sessionPlanForm, setSessionPlanForm] = useState({
    session_number: 1,
    session_title: '',
    key_concepts: '',
    practice_exercises: '',
    tutor_note: '',
    source: '',
    generated_by_ai: false,
  });

  const [milestoneEdits, setMilestoneEdits] = useState({});
  const [savingMilestoneId, setSavingMilestoneId] = useState(null);

  const [attendanceForm, setAttendanceForm] = useState({
    session_date: toLocalDateKey(new Date()),
    duration_hours: 1.5,
    lesson_content: '',
    student_progress: '',
    is_trial: false,
  });
  const [selectedScheduleSlot, setSelectedScheduleSlot] = useState(null);
  const [creatingLog, setCreatingLog] = useState(false);

  const reviewSectionRef = useRef(null);
  const [reviewForm, setReviewForm] = useState({
    review_type: 'PERIODIC',
    period_label: '',
    rating: 5,
    comment: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  // Report Modal state (z-50 overlay)
  const [reportModal, setReportModal] = useState({ open: false, reviewId: null, reason: '' });
  const [reporting, setReporting] = useState(false);

  // Schedule Changes (Báo vắng & Đổi lịch bù 2 chiều)
  const [scheduleChanges, setScheduleChanges] = useState([]);
  const [absenceModalOpen, setAbsenceModalOpen] = useState(false);
  const [absenceForm, setAbsenceForm] = useState({
    original_date: toLocalDateKey(new Date()),
    makeup_date: '',
    makeup_shift: '',
    reason: '',
  });
  const [selectedMakeupDay, setSelectedMakeupDay] = useState(null);
  const [submittingAbsence, setSubmittingAbsence] = useState(false);
  const [respondingChangeId, setRespondingChangeId] = useState(null);
  const [confirmingTrial, setConfirmingTrial] = useState(false);
  const [officialModalOpen, setOfficialModalOpen] = useState(false);
  const [activatingOfficial, setActivatingOfficial] = useState(false);

  // Điều chỉnh mức học phí tham khảo 2 chiều trong lớp
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [rateForm, setRateForm] = useState({ proposed_rate: '', reason: '' });
  const [submittingRateProposal, setSubmittingRateProposal] = useState(false);
  const [respondingRateProposal, setRespondingRateProposal] = useState(false);

  const fetchClass = useCallback(async () => {
    try {
      const [classRes, changesRes] = await Promise.all([
        axiosClient.get(`/classes/${id}`),
        axiosClient.get(`/classes/${id}/schedule-changes`).catch(() => ({ data: { data: null } })),
      ]);
      const data = classRes.data.data;
      setClassData(data);
      setScheduleChanges(
        Array.isArray(changesRes.data?.data) ? changesRes.data.data : data.schedule_changes || []
      );

      // Trong giai đoạn TRIAL, phiếu điểm danh tự động là Buổi học thử miễn phí; khi ACTIVE sẽ tính phí bình thường
      setAttendanceForm((prev) => ({
        ...prev,
        is_trial: data.status === 'TRIAL',
      }));

      const edits = {};
      (data.learning_path?.milestones || []).forEach((m) => {
        edits[m.id] = { status: m.status, tutor_note: m.tutor_note || '' };
      });
      setMilestoneEdits(edits);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải không gian lớp học.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchClass();
  }, [fetchClass]);

  const isStudent = user?.role === 'STUDENT';
  const isTutor = user?.role === 'TUTOR';

  const handleUpdateClassStatus = async (nextStatus) => {
    try {
      const res = await axiosClient.patch(`/classes/${id}/status`, { status: nextStatus });
      toast.success(res.data.message);
      fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái lớp.');
    }
  };

  const handleConfirmTrialByTutor = async () => {
    setConfirmingTrial(true);
    try {
      const res = await axiosClient.patch(`/classes/${id}/confirm-trial`);
      toast.success(res.data.message);
      const updated = res.data?.data;
      if (updated) {
        setClassData((prev) =>
          prev
            ? {
                ...prev,
                status: updated.status || 'TRIAL',
                trial_confirmed: updated.trial_confirmed ?? true,
              }
            : prev
        );
      }
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xác nhận lịch dạy thử.');
    } finally {
      setConfirmingTrial(false);
    }
  };

  const handleActivateOfficialClass = async () => {
    setActivatingOfficial(true);
    try {
      const res = await axiosClient.patch(`/classes/${id}/confirm-official`);
      toast.success(res.data.message);
      const updated = res.data?.data;
      if (updated) {
        setClassData((prev) =>
          prev
            ? {
                ...prev,
                status: updated.status || 'ACTIVE',
                trial_confirmed: true,
              }
            : prev
        );
      }
      setOfficialModalOpen(false);
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể chốt mở lớp chính thức.');
    } finally {
      setActivatingOfficial(false);
    }
  };

  const openRateModal = () => {
    setRateForm({
      proposed_rate: String(classData?.rate_per_session || 150000),
      reason: '',
    });
    setRateModalOpen(true);
  };

  const handleSubmitRateProposal = async (e) => {
    e.preventDefault();
    const numericRate = Math.round(Number(rateForm.proposed_rate));
    if (!Number.isFinite(numericRate) || numericRate < 50000 || numericRate > 5000000) {
      toast.error('Mức học phí đề xuất không hợp lệ (từ 50.000đ đến 5.000.000đ/buổi).');
      return;
    }
    if (numericRate === Number(classData?.rate_per_session)) {
      toast.error('Mức học phí mới phải khác mức học phí tham khảo hiện tại.');
      return;
    }
    if (rateForm.reason.trim().length < 3) {
      toast.error('Vui lòng nhập ghi chú lý do điều chỉnh mức học phí.');
      return;
    }

    setSubmittingRateProposal(true);
    try {
      const res = await axiosClient.post(`/classes/${id}/rate-proposal`, {
        proposed_rate: numericRate,
        reason: rateForm.reason.trim(),
      });
      toast.success(res.data?.message || 'Đã gửi đề xuất điều chỉnh mức học phí!');
      setRateModalOpen(false);
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi đề xuất điều chỉnh mức học phí.');
    } finally {
      setSubmittingRateProposal(false);
    }
  };

  const handleRespondRateProposal = async (decision) => {
    setRespondingRateProposal(true);
    try {
      const res = await axiosClient.patch(`/classes/${id}/rate-proposal/respond`, { decision });
      toast.success(res.data?.message || 'Đã phản hồi đề xuất điều chỉnh mức học phí.');
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xử lý đề xuất mức học phí.');
    } finally {
      setRespondingRateProposal(false);
    }
  };

  const handleCancelRateProposal = async () => {
    setRespondingRateProposal(true);
    try {
      const res = await axiosClient.delete(`/classes/${id}/rate-proposal`);
      toast.success(res.data?.message || 'Đã thu hồi đề xuất điều chỉnh mức học phí.');
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể thu hồi đề xuất.');
    } finally {
      setRespondingRateProposal(false);
    }
  };

  const getNextSessionNumber = () => {
    const list = classData?.learning_path?.milestones || [];
    const maxNum = list.reduce((m, item) => Math.max(m, Number(item.week_number) || 0), 0);
    return maxNum + 1;
  };

  const handleSuggestNextSessionPlan = async () => {
    setSuggestingPlan(true);
    try {
      const res = await axiosClient.post(`/classes/${id}/next-session-plan/suggest`);
      const d = res.data?.data || {};
      setSessionPlanForm({
        session_number: d.session_number || getNextSessionNumber(),
        session_title: d.session_title || '',
        key_concepts: d.key_concepts || '',
        practice_exercises: d.practice_exercises || '',
        tutor_note: '',
        source: d.source || '',
        generated_by_ai: true,
      });
      setSessionPlanOpen(true);
      toast.success(
        res.data?.message || 'AI đã gợi ý kế hoạch buổi học tiếp theo — bạn có thể chỉnh sửa trước khi lưu!'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tạo gợi ý kế hoạch buổi học tiếp theo.');
    } finally {
      setSuggestingPlan(false);
    }
  };

  const handleOpenManualSessionPlan = () => {
    setSessionPlanForm({
      session_number: getNextSessionNumber(),
      session_title: '',
      key_concepts: '',
      practice_exercises: '',
      tutor_note: '',
      source: 'manual',
      generated_by_ai: false,
    });
    setSessionPlanOpen(true);
  };

  const handleSaveNextSessionPlan = async (e) => {
    e.preventDefault();
    if (!sessionPlanForm.session_title.trim()) {
      toast.error('Vui lòng nhập chủ đề buổi học.');
      return;
    }
    if (!sessionPlanForm.key_concepts.trim() && !sessionPlanForm.practice_exercises.trim()) {
      toast.error('Vui lòng nhập kiến thức trọng tâm hoặc bài tập rèn luyện.');
      return;
    }

    setSavingSessionPlan(true);
    try {
      const res = await axiosClient.post(`/classes/${id}/milestones`, {
        week_number: sessionPlanForm.session_number,
        topic_title: sessionPlanForm.session_title.trim(),
        key_concepts: sessionPlanForm.key_concepts.trim(),
        practice_exercises: sessionPlanForm.practice_exercises.trim(),
        tutor_note: sessionPlanForm.tutor_note.trim() || null,
        generated_by_ai: sessionPlanForm.generated_by_ai,
      });
      toast.success(res.data?.message || 'Đã lưu kế hoạch buổi học để Phụ huynh / Học sinh xem trước!');
      setSessionPlanOpen(false);
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu kế hoạch buổi học.');
    } finally {
      setSavingSessionPlan(false);
    }
  };

  const handleQuickCompleteMilestone = async (milestone) => {
    setSavingMilestoneId(milestone.id);
    try {
      const note = milestoneEdits[milestone.id]?.tutor_note ?? milestone.tutor_note ?? '';
      await axiosClient.patch(`/classes/${id}/milestones/${milestone.id}`, {
        status: 'COMPLETED',
        tutor_note: note,
      });
      toast.success(`Đã đánh dấu hoàn thành Buổi/Mục ${milestone.week_number}!`);
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái hoàn thành.');
    } finally {
      setSavingMilestoneId(null);
    }
  };

  const handleSaveMilestone = async (milestoneId) => {
    const payload = milestoneEdits[milestoneId];
    if (!payload) return;
    setSavingMilestoneId(milestoneId);
    try {
      await axiosClient.patch(`/classes/${id}/milestones/${milestoneId}`, payload);
      toast.success('Đã cập nhật tiến độ chuyên đề tuần học!');
      fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi cập nhật chuyên đề.');
    } finally {
      setSavingMilestoneId(null);
    }
  };

  const handleCreateAttendance = async (e) => {
    e.preventDefault();
    const existingLogs = classData?.attendance_logs || [];
    const isDuplicate = existingLogs.some(
      (item) => toLocalDateKey(item.session_date) === attendanceForm.session_date
    );
    if (isDuplicate) {
      toast.error(
        `Lớp học đã có phiếu điểm danh trong ngày ${formatDateVN(attendanceForm.session_date)}. Vui lòng chọn ngày khác.`
      );
      return;
    }

    setCreatingLog(true);
    try {
      const res = await axiosClient.post(`/classes/${id}/attendance`, {
        ...attendanceForm,
        is_trial: Boolean(attendanceForm.is_trial),
      });
      toast.success(res.data.message);
      setAttendanceForm({
        session_date: toLocalDateKey(new Date()),
        duration_hours: 1.5,
        lesson_content: '',
        student_progress: '',
        is_trial: false,
      });
      setSelectedScheduleSlot(null);
      await fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tạo phiếu điểm danh.');
    } finally {
      setCreatingLog(false);
    }
  };

  const handleQuickSelectSchedule = (slot, mode = 'AGREED') => {
    const upcomingDate = toLocalDateKey(getNextDateForDayOfWeek(slot.day_of_week));
    setAttendanceForm((f) => ({
      ...f,
      session_date: upcomingDate,
    }));
    setSelectedScheduleSlot({
      day_of_week: Number(slot.day_of_week),
      shift: slot.shift,
      mode,
    });
  };

  const handleQuickSelectApprovedMakeup = (changeItem) => {
    const dateKey = toLocalDateKey(changeItem.makeup_date);
    const dayOfWeek = getDayOfWeekFromDateKey(dateKey);
    setAttendanceForm((f) => ({
      ...f,
      session_date: dateKey,
    }));
    setSelectedScheduleSlot({
      day_of_week: dayOfWeek,
      shift: changeItem.makeup_shift,
      mode: 'APPROVED_MAKEUP',
      changeId: changeItem.id,
      original_date: changeItem.original_date,
    });
  };

  const openAbsenceModal = () => {
    const agreedList = sortSchedules(classData?.agreed_schedules || []);
    const defaultOriginalDate =
      agreedList.length > 0
        ? getUpcomingDatesForDayOfWeek(agreedList[0].day_of_week, 1)[0]
        : toLocalDateKey(new Date());

    setAbsenceForm({
      original_date: defaultOriginalDate,
      makeup_date: '',
      makeup_shift: '',
      reason: '',
    });
    setSelectedMakeupDay(null);
    setAbsenceModalOpen(true);
  };

  const handlePickMakeupMatrixSlot = (dayOfWeek, shift) => {
    const upcoming = getUpcomingDatesForDayOfWeek(dayOfWeek, 3);
    const preferredDate =
      upcoming.find((d) => d !== absenceForm.original_date) || upcoming[0];
    setSelectedMakeupDay(Number(dayOfWeek));
    setAbsenceForm((f) => ({
      ...f,
      makeup_date: preferredDate,
      makeup_shift: shift,
    }));
  };

  const handleSubmitAbsence = async (e) => {
    e.preventDefault();
    if (!absenceForm.original_date) {
      toast.error('Vui lòng chọn ngày buổi học xin báo vắng.');
      return;
    }
    if (!absenceForm.reason.trim() || absenceForm.reason.trim().length < 3) {
      toast.error('Vui lòng nhập lý do báo vắng đột xuất (tối thiểu 3 ký tự).');
      return;
    }
    if (!absenceForm.makeup_date || !absenceForm.makeup_shift) {
      toast.error('Vui lòng chọn một ca rảnh của Gia sư trong ma trận để xếp lịch học bù.');
      return;
    }

    setSubmittingAbsence(true);
    try {
      const res = await axiosClient.post(`/classes/${id}/schedule-changes`, {
        original_date: absenceForm.original_date,
        makeup_date: absenceForm.makeup_date,
        makeup_shift: absenceForm.makeup_shift,
        reason: absenceForm.reason.trim(),
      });
      toast.success(res.data.message);
      setAbsenceModalOpen(false);
      fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi yêu cầu báo vắng & học bù.');
    } finally {
      setSubmittingAbsence(false);
    }
  };

  const handleRespondScheduleChange = async (changeId, status) => {
    setRespondingChangeId(changeId);
    try {
      const res = await axiosClient.patch(`/classes/schedule-changes/${changeId}`, { status });
      toast.success(res.data.message);
      fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật trạng thái lịch học bù.');
    } finally {
      setRespondingChangeId(null);
    }
  };

  const handleConfirmAttendance = async (logId, status) => {
    try {
      const res = await axiosClient.patch(`/attendance/${logId}/confirm`, { status });
      toast.success(res.data.message);
      fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể cập nhật điểm danh.');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await axiosClient.post(`/classes/${id}/reviews`, {
        rating: reviewForm.rating,
        comment: reviewForm.comment,
        review_type: reviewForm.review_type,
        period_label: reviewForm.period_label.trim() || undefined,
      });
      toast.success(res.data.message);
      setReviewForm({
        review_type: 'PERIODIC',
        period_label: '',
        rating: 5,
        comment: '',
      });
      fetchClass();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể gửi đánh giá.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleConfirmReport = async (e) => {
    e.preventDefault();
    if (!reportModal.reason.trim()) {
      toast.error('Vui lòng nhập lý do báo cáo.');
      return;
    }
    setReporting(true);
    try {
      const res = await axiosClient.post(`/reviews/${reportModal.reviewId}/report`, {
        report_reason: reportModal.reason.trim(),
      });
      toast.success(res.data.message);
      setReportModal({ open: false, reviewId: null, reason: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể báo cáo đánh giá.');
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="card h-96 animate-pulse p-8" />
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-900">Không tìm thấy thông tin lớp học</h2>
        <Link to="/" className="btn-primary mt-4">
          Về trang chủ
        </Link>
      </div>
    );
  }

  const stats = classData.summary_stats || {};
  const milestones = classData.learning_path?.milestones || [];
  const logs = classData.attendance_logs || [];
  const eligibility = classData.review_eligibility || {};
  const agreedSchedules = sortSchedules(classData.agreed_schedules || []);
  const tutorAvailability = sortSchedules(classData.tutor?.availability_schedules || []);
  const agreedKeySet = new Set(agreedSchedules.map((s) => `${Number(s.day_of_week)}-${s.shift}`));
  const tutorAvailKeySet = new Set(
    tutorAvailability.map((s) => `${Number(s.day_of_week)}-${s.shift}`)
  );
  const makeupSlotsCount = tutorAvailability.filter(
    (s) => !agreedKeySet.has(`${Number(s.day_of_week)}-${s.shift}`)
  ).length;
  const loggedDateKeySet = new Set(logs.map((l) => toLocalDateKey(l.session_date)));
  const isDuplicateSessionDate = loggedDateKeySet.has(attendanceForm.session_date);
  const todayDateKey = toLocalDateKey(new Date());
  // Sắp xếp các nút "Đúng lịch học đã chốt" theo đúng thứ tự ngày sắp tới tăng dần (từ hôm nay trở đi)
  const chronologicalAgreedSchedules = agreedSchedules
    .map((slot) => {
      const upcomingDateObj = getNextDateForDayOfWeek(slot.day_of_week);
      return {
        ...slot,
        upcomingDateObj,
        upcomingDateKey: toLocalDateKey(upcomingDateObj),
      };
    })
    .sort(
      (a, b) =>
        a.upcomingDateKey.localeCompare(b.upcomingDateKey) ||
        (SHIFT_SORT_ORDER[a.shift] || 9) - (SHIFT_SORT_ORDER[b.shift] || 9)
    );
  const hasTrialAttendanceLog = Boolean(
    stats.has_trial_log || logs.some((item) => item.is_trial)
  );
  const billableSessionsCount =
    stats.billable_sessions ??
    logs.filter((l) => l.status === 'CONFIRMED' && !l.is_trial).length;
  const trialSessionsCount =
    stats.trial_sessions ?? logs.filter((l) => l.is_trial).length;
  const studentContact = classData.student_contact_profile || {
    is_contact_unlocked:
      Boolean(classData.trial_confirmed) ||
      classData.status === 'ACTIVE' ||
      classData.status === 'COMPLETED',
    full_name: classData.student?.user?.full_name || '',
    phone: classData.student?.user?.phone || null,
    grade_level: classData.student?.student_grade || classData.grade_level,
    school_name: classData.student?.school_name || null,
    district_ward: classData.student?.ward || classData.request?.ward || 'TP. Huế',
    address_detail: classData.student?.address || null,
    current_level: classData.request?.current_level || null,
    learning_goal: classData.request?.learning_goal || null,
  };
  const isContactUnlocked = Boolean(
    studentContact.is_contact_unlocked &&
      (Boolean(classData.trial_confirmed) ||
        classData.status === 'ACTIVE' ||
        classData.status === 'COMPLETED' ||
        user?.role === 'ADMIN')
  );
  const approvedScheduleChanges = scheduleChanges.filter((item) => item.status === 'APPROVED');
  const pendingScheduleChanges = scheduleChanges.filter((item) => item.status === 'PENDING');
  const canRequestAbsence =
    (isStudent || isTutor) && classData.status !== 'CANCELLED' && classData.status !== 'COMPLETED';
  const absenceMakeupDayCheck = getDayOfWeekFromDateKey(absenceForm.makeup_date);
  const isSelectedMakeupValid = Boolean(
    absenceMakeupDayCheck &&
      absenceForm.makeup_shift &&
      tutorAvailKeySet.has(`${absenceMakeupDayCheck}-${absenceForm.makeup_shift}`)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to={isTutor ? '/tutor/classes' : '/student/classes'}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách lớp học
      </Link>

      {/* Top Class Header Banner */}
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                Lớp {classData.subject} — {classData.grade_level}
              </h1>
              <StatusBadge
                status={
                  classData.status === 'TRIAL' && !classData.trial_confirmed
                    ? 'TRIAL_UNCONFIRMED'
                    : classData.status
                }
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                Gia sư: <strong>{classData.tutor?.user?.full_name}</strong> (
                {classData.tutor?.university || 'ĐH Huế'})
              </span>
              <VerifiedBadge status={classData.tutor?.verification_status} compact />
              <span>
                Học sinh: <strong>{classData.student?.user?.full_name}</strong> (
                {classData.student?.student_grade ? `${classData.student.student_grade} • ` : ''}
                Phường {classData.student?.ward || 'Huế'})
              </span>
            </div>

            {/* Học phí tham khảo thỏa thuận & nút điều chỉnh dành cho Gia sư */}
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-900">
                <Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Học phí tham khảo thỏa thuận:</span>
                <strong className="text-sm font-extrabold text-emerald-700">
                  {formatCurrencyVND(classData.rate_per_session)}/buổi
                </strong>
              </div>
              {isTutor && !['CANCELLED', 'COMPLETED'].includes(classData.status) && (
                <button
                  type="button"
                  onClick={openRateModal}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Điều chỉnh mức học phí</span>
                </button>
              )}
              <span className="text-[11px] text-slate-400">
                (Hai bên tự đối soát &amp; thanh toán trực tiếp theo số buổi thực học)
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {(isStudent || isTutor) && classData.status !== 'CANCELLED' && (
              <Link
                to={`/messages?classId=${classData.id}`}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm transition-all hover:bg-indigo-100"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>Nhắn tin trao đổi</span>
              </Link>
            )}
            {isStudent && eligibility.can_review && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('reviews');
                  if (classData.status === 'COMPLETED' && eligibility.can_submit_final) {
                    setReviewForm((f) => ({
                      ...f,
                      review_type: 'FINAL',
                      period_label: 'Tổng kết khóa học',
                    }));
                  }
                  setTimeout(() => {
                    reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 60);
                }}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 shadow-sm transition-all hover:bg-amber-100"
              >
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <span>Đánh giá định kỳ / Tổng kết gia sư</span>
              </button>
            )}
            {/* GIAO DIỆN HỌC SINH: Tuyệt đối KHÔNG hiện nút "Xác nhận lịch dạy thử"; chỉ hiện nút "Chốt mở lớp chính thức" khi Gia sư đã xác nhận (trial_confirmed === true) */}
            {isStudent && classData.status === 'TRIAL' && Boolean(classData.trial_confirmed) && (
              <button
                type="button"
                disabled={activatingOfficial}
                onClick={() => setOfficialModalOpen(true)}
                className="btn-primary shadow-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {activatingOfficial ? 'Đang mở lớp chính thức...' : 'Chốt mở lớp chính thức'}
                </span>
              </button>
            )}
            {isStudent && classData.status === 'TRIAL' && !classData.trial_confirmed && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800">
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>Đang chờ Gia sư xác nhận lịch dạy thử</span>
              </span>
            )}

            {/* GIAO DIỆN GIA SƯ: Tuyệt đối KHÔNG hiện nút "Chốt mở lớp chính thức"; chỉ hiện nút "Xác nhận lịch dạy thử" khi trial_confirmed === false */}
            {isTutor && classData.status === 'TRIAL' && !classData.trial_confirmed && (
              <div className="flex flex-col items-end gap-1">
                <button
                  type="button"
                  disabled={
                    classData.tutor?.verification_status !== 'VERIFIED' || confirmingTrial
                  }
                  onClick={handleConfirmTrialByTutor}
                  className={
                    classData.tutor?.verification_status !== 'VERIFIED'
                      ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-400'
                      : 'btn-success'
                  }
                >
                  {classData.tutor?.verification_status !== 'VERIFIED' ? (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>Cần xác thực 3 lớp để xác nhận dạy thử</span>
                    </>
                  ) : (
                    <>
                      <CalendarCheck2 className="h-4 w-4" />
                      <span>{confirmingTrial ? 'Đang xác nhận...' : 'Xác nhận lịch dạy thử'}</span>
                    </>
                  )}
                </button>
                {classData.tutor?.verification_status !== 'VERIFIED' && (
                  <Link
                    to="/tutor/profile"
                    className="text-[11px] font-semibold text-amber-700 underline hover:text-amber-900"
                  >
                    Hoàn tất xác thực thẻ sinh viên ngay →
                  </Link>
                )}
              </div>
            )}
            {isTutor && classData.status === 'TRIAL' && Boolean(classData.trial_confirmed) && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs font-semibold text-amber-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  Đã xác nhận lịch dạy thử • Chờ Học sinh chốt mở lớp chính thức sau buổi thử
                </span>
              </span>
            )}
            {(isStudent || isTutor) && classData.status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => handleUpdateClassStatus('COMPLETED')}
                className="btn-secondary"
              >
                Hoàn thành khóa học
              </button>
            )}
          </div>
        </div>

        {/* Pending Reference Tuition Rate Adjustment Proposal Banner */}
        {classData.pending_rate_proposal &&
          Number(classData.pending_rate_proposal.proposed_rate) > 0 && (
            <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-sm">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Wallet className="h-3 w-3" />
                      Đề xuất điều chỉnh học phí tham khảo
                    </span>
                    <span className="text-[11px] text-amber-800">
                      Gia sư <strong>{classData.pending_rate_proposal.requested_by_name || classData.tutor?.user?.full_name}</strong> gửi ngày{' '}
                      {formatDateVN(classData.pending_rate_proposal.created_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-slate-600 line-through">
                      {formatCurrencyVND(
                        classData.pending_rate_proposal.previous_rate ?? classData.rate_per_session
                      )}
                      /buổi
                    </span>
                    <span className="font-bold text-amber-700">→</span>
                    <span className="font-extrabold text-emerald-700">
                      {formatCurrencyVND(classData.pending_rate_proposal.proposed_rate)}/buổi
                    </span>
                  </div>

                  {classData.pending_rate_proposal.reason && (
                    <p className="text-slate-700">
                      <strong className="text-slate-900">Lý do điều chỉnh:</strong>{' '}
                      {classData.pending_rate_proposal.reason}
                    </p>
                  )}

                  <p className="text-[11px] text-amber-900/80">
                    {isStudent
                      ? 'Khi bấm xác nhận, mức học phí tham khảo thỏa thuận của lớp sẽ được cập nhật và tự động ghi lại một dòng xác nhận trong khung chat của lớp.'
                      : 'Đang chờ Phụ huynh / Học sinh xác nhận. Mức học phí tham khảo chỉ thay đổi sau khi được xác nhận.'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {isStudent && (
                    <>
                      <button
                        type="button"
                        disabled={respondingRateProposal}
                        onClick={() => handleRespondRateProposal('APPROVED')}
                        className="btn-success px-3.5 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {respondingRateProposal
                            ? 'Đang xác nhận...'
                            : 'Xác nhận mức học phí mới'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={respondingRateProposal}
                        onClick={() => handleRespondRateProposal('REJECTED')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Từ chối</span>
                      </button>
                    </>
                  )}

                  {isTutor && (
                    <button
                      type="button"
                      disabled={respondingRateProposal}
                      onClick={handleCancelRateProposal}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Thu hồi đề xuất</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        {/* Student Contact & Teaching Location Card for Tutor / Admin */}
        {(isTutor || user?.role === 'ADMIN') && (
          <div
            className={`mt-5 rounded-2xl border p-4 ${
              isContactUnlocked
                ? 'border-emerald-200/80 bg-emerald-50/40'
                : 'border-amber-200/80 bg-amber-50/40'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                    isContactUnlocked
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-500 text-white'
                  }`}
                >
                  {isContactUnlocked ? (
                    <MapPin className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Thông tin liên hệ &amp; Địa điểm dạy học
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isContactUnlocked
                      ? 'Hồ sơ địa chỉ chi tiết và số điện thoại liên hệ của Học sinh tại TP. Huế'
                      : 'Số nhà chi tiết và số điện thoại được bảo mật cho đến khi bạn bấm "Xác nhận lịch dạy thử"'}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  isContactUnlocked
                    ? 'border-emerald-200 bg-white text-emerald-700'
                    : 'border-amber-200 bg-white text-amber-700'
                }`}
              >
                {isContactUnlocked ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Đã mở khóa liên hệ
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3 text-amber-600" />
                    Đang bảo mật quyền riêng tư
                  </>
                )}
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* Address */}
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>Địa chỉ dạy cụ thể</span>
                </div>
                {isContactUnlocked ? (
                  <p className="mt-1.5 font-semibold leading-relaxed text-slate-700">
                    {studentContact.address_detail ||
                      `Phường ${studentContact.district_ward || 'TP. Huế'}, TP. Huế`}
                  </p>
                ) : (
                  <div className="mt-1.5 space-y-1">
                    <p className="font-semibold text-slate-700">
                      Khu vực: Phường {studentContact.district_ward || 'TP. Huế'}, TP. Huế
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-amber-700">
                      <Lock className="h-3 w-3 shrink-0" />
                      <span>Số nhà cụ thể ẩn để bảo vệ quyền riêng tư</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Phone */}
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Số điện thoại liên hệ</span>
                </div>
                {isContactUnlocked ? (
                  studentContact.phone ? (
                    <div className="mt-1.5">
                      <a
                        href={`tel:${studentContact.phone}`}
                        className="inline-flex items-center gap-1.5 font-mono text-sm font-extrabold text-indigo-700 hover:underline"
                      >
                        {studentContact.phone}
                      </a>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Liên hệ Học sinh / Gia đình trước buổi dạy
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-slate-500">Học sinh chưa cập nhật số điện thoại</p>
                  )
                ) : (
                  <div className="mt-1.5 space-y-1">
                    <p className="font-mono text-sm font-bold tracking-wider text-slate-400">
                      09•• ••• •••
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-amber-700">
                      <Lock className="h-3 w-3 shrink-0" />
                      <span>Mở khóa sau khi xác nhận dạy thử</span>
                    </p>
                  </div>
                )}
              </div>

              {/* School & Learning Goal */}
              <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <School className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span>Trường học &amp; Mục tiêu đầu vào</span>
                </div>
                <div className="mt-1.5 space-y-1 text-slate-700">
                  <p>
                    <strong>Trường / Lớp:</strong>{' '}
                    {studentContact.school_name
                      ? `${studentContact.school_name} (${studentContact.grade_level})`
                      : studentContact.grade_level || classData.grade_level}
                  </p>
                  {studentContact.current_level && (
                    <p className="line-clamp-2 text-[11px] text-slate-600">
                      <strong className="text-slate-800">Học lực:</strong>{' '}
                      {studentContact.current_level}
                    </p>
                  )}
                  <p className="flex items-start gap-1 text-[11px] leading-relaxed text-slate-600">
                    <Target className="mt-0.5 h-3 w-3 shrink-0 text-indigo-500" />
                    <span>
                      <strong className="text-slate-800">Mục tiêu:</strong>{' '}
                      {studentContact.learning_goal ||
                        'Củng cố kiến thức nền tảng và cải thiện điểm số theo lộ trình học tập.'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Agreed Fixed Weekly Schedule Block */}
        <div className="mt-5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 via-blue-50/50 to-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                <CalendarClock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Lịch học cố định hàng tuần của lớp
                </h2>
                <p className="text-[11px] text-slate-500">
                  Các khung giờ đã chốt từ lịch rảnh của Gia sư để theo dõi và điểm danh hàng tuần
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {agreedSchedules.length > 0 && (
                <span className="whitespace-nowrap rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-bold text-indigo-700">
                  {agreedSchedules.length} buổi / tuần
                </span>
              )}
              {canRequestAbsence && (
                <button
                  type="button"
                  onClick={openAbsenceModal}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 shadow-sm transition hover:bg-amber-100"
                >
                  <CalendarOff className="h-3.5 w-3.5" />
                  <span>Báo vắng &amp; Đổi lịch bù</span>
                </button>
              )}
            </div>
          </div>

          {agreedSchedules.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {agreedSchedules.map((slot) => {
                const info = getSlotInfo(slot);
                return (
                  <div
                    key={`${slot.day_of_week}-${slot.shift}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-white px-3 py-2 text-xs shadow-sm"
                  >
                    <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      {info.dayShort}
                    </span>
                    <span className="font-bold text-slate-800">
                      {info.dayLabel} • {info.shiftLabel}
                    </span>
                    {info.shiftTime && (
                      <span className="text-[11px] font-medium text-slate-400">
                        ({info.shiftTime})
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Approved Makeup Session Badges right beside fixed schedule */}
              {approvedScheduleChanges.map((change) => {
                const makeupDateKey = toLocalDateKey(change.makeup_date);
                const makeupDay = getDayOfWeekFromDateKey(makeupDateKey);
                const info = getSlotInfo({ day_of_week: makeupDay, shift: change.makeup_shift });
                return (
                  <div
                    key={`approved-makeup-${change.id}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs shadow-sm"
                  >
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      <CalendarCheck2 className="h-3 w-3" />
                      Lịch học bù đã chốt
                    </span>
                    <span className="font-bold text-emerald-900">
                      {info.dayLabel}, {formatDateVN(change.makeup_date)} • {info.shiftLabel}
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700/80">
                      (bù ngày {formatDateVN(change.original_date)})
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-2.5 space-y-2">
              <p className="text-xs text-slate-500">
                Lớp học chưa thiết lập lịch cố định cụ thể — Gia sư và Học sinh tự thỏa thuận ca học
                linh hoạt hàng tuần.
              </p>
              {approvedScheduleChanges.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {approvedScheduleChanges.map((change) => {
                    const makeupDateKey = toLocalDateKey(change.makeup_date);
                    const makeupDay = getDayOfWeekFromDateKey(makeupDateKey);
                    const info = getSlotInfo({
                      day_of_week: makeupDay,
                      shift: change.makeup_shift,
                    });
                    return (
                      <div
                        key={`approved-makeup-empty-${change.id}`}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs shadow-sm"
                      >
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          <CalendarCheck2 className="h-3 w-3" />
                          Lịch học bù đã chốt
                        </span>
                        <span className="font-bold text-emerald-900">
                          {info.dayLabel}, {formatDateVN(change.makeup_date)} •{' '}
                          {info.shiftLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Two-Way Absence & Makeup Requests Panel */}
          {scheduleChanges.length > 0 && (
            <div className="mt-4 border-t border-indigo-100/90 pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <CalendarOff className="h-3.5 w-3.5 text-amber-600" />
                  Yêu cầu Báo vắng &amp; Lịch học bù của lớp ({scheduleChanges.length})
                </span>
                {pendingScheduleChanges.length > 0 && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                    {pendingScheduleChanges.length} yêu cầu chờ duyệt
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {scheduleChanges.map((item) => {
                  const makeupDateKey = toLocalDateKey(item.makeup_date);
                  const makeupDay = getDayOfWeekFromDateKey(makeupDateKey);
                  const slotInfo = getSlotInfo({
                    day_of_week: makeupDay,
                    shift: item.makeup_shift,
                  });
                  const isRequesterStudent = item.requester_role === 'STUDENT';
                  const requesterName = isRequesterStudent
                    ? classData.student?.user?.full_name
                    : classData.tutor?.user?.full_name;
                  const canApproveOrReject =
                    item.status === 'PENDING' &&
                    ((isTutor && isRequesterStudent) ||
                      (isStudent && !isRequesterStudent) ||
                      user?.role === 'ADMIN');

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border bg-white p-3.5 shadow-sm transition-all ${
                        item.status === 'PENDING'
                          ? 'border-amber-200 ring-1 ring-amber-100'
                          : item.status === 'APPROVED'
                            ? 'border-emerald-200'
                            : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                        <div className="min-w-0 flex-1 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                isRequesterStudent
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              {isRequesterStudent ? 'Học sinh báo vắng' : 'Gia sư báo vắng'}
                            </span>
                            <span className="font-bold text-slate-900">{requesterName}</span>
                            <StatusBadge
                              status={
                                item.status === 'PENDING' ? 'PENDING_APPROVAL' : item.status
                              }
                            />
                            <span className="text-[11px] text-slate-400">
                              • Gửi ngày {formatDateVN(item.created_at)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
                            <span>
                              <strong>Ngày nghỉ:</strong>{' '}
                              <span className="font-semibold text-rose-600">
                                {formatDateVN(item.original_date)}
                              </span>
                            </span>
                            <span>
                              <strong>Đề xuất học bù:</strong>{' '}
                              <span className="font-semibold text-emerald-700">
                                {slotInfo.dayLabel}, {formatDateVN(item.makeup_date)} •{' '}
                                {slotInfo.shiftLabel}
                                {slotInfo.shiftTime ? ` (${slotInfo.shiftTime})` : ''}
                              </span>
                            </span>
                          </div>

                          <p className="text-slate-600">
                            <strong className="text-slate-800">Lý do:</strong> {item.reason}
                          </p>
                        </div>

                        {canApproveOrReject && (
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={respondingChangeId === item.id}
                              onClick={() => handleRespondScheduleChange(item.id, 'APPROVED')}
                              className="btn-success px-3 py-1.5 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {respondingChangeId === item.id ? 'Đang xử lý...' : 'Duyệt lịch bù'}
                            </button>
                            <button
                              type="button"
                              disabled={respondingChangeId === item.id}
                              onClick={() => handleRespondScheduleChange(item.id, 'REJECTED')}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Từ chối
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Summary KPI Strip — Thống kê tiến độ & số buổi thực học (không tính tổng tiền) */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-indigo-700">
              Tiến độ học tập
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-indigo-950">
              {stats.progress_percent || 0}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {stats.completed_milestones || 0} / {stats.total_milestones || 0} buổi đã lập
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Tổng buổi đã ghi nhận
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
              {logs.length} buổi
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Tổng {stats.total_confirmed_hours || 0} giờ đã xác nhận
            </p>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              Buổi đã xác nhận
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-emerald-800">
              {stats.confirmed_sessions || 0} buổi
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Phụ huynh / Học sinh đã xác nhận
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
              Buổi chờ xác nhận
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-amber-700">
              {stats.pending_sessions || 0} buổi
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Tham khảo: {formatCurrencyVND(classData.rate_per_session)}/buổi
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {[
          {
            key: 'learning_path',
            label: `Tiến độ học tập (${milestones.length})`,
            icon: Sparkles,
          },
          {
            key: 'attendance',
            label: `Điểm danh & Số buổi thực học (${logs.length} buổi)`,
            icon: BookOpenCheck,
          },
          {
            key: 'reviews',
            label: `Đánh giá định kỳ & Tổng kết (${classData.reviews?.length || 0})`,
            icon: Star,
          },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                activeTab === t.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/40'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: VERTICAL VISUAL TIMELINE FOR LEARNING PROGRESS & NEXT-SESSION AI PLANNER */}
      {activeTab === 'learning_path' && (
        <div className="mt-6 space-y-6">
          {/* Progress Overview & Next-Session AI Planner Controls */}
          <div className="card p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    Kế hoạch &amp; Tiến độ từng buổi học
                  </h2>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {classData.learning_path?.summary ||
                    'Gia sư có thể nhờ AI gợi ý nội dung trọng tâm trước từng buổi học dựa trên các buổi đã điểm danh gần nhất, hoặc tự soạn kế hoạch để Phụ huynh / Học sinh theo dõi trước buổi dạy.'}
                </p>
              </div>

              {isTutor && classData.status !== 'CANCELLED' && (
                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={suggestingPlan}
                    onClick={handleSuggestNextSessionPlan}
                    className="btn-primary text-xs shadow-sm"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {suggestingPlan
                        ? 'AI đang gợi ý buổi tiếp theo...'
                        : 'Gợi ý kế hoạch buổi học tiếp theo (AI)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenManualSessionPlan}
                    className="btn-secondary text-xs"
                  >
                    <PlusCircle className="h-4 w-4 text-indigo-600" />
                    <span>+ Tự thêm kế hoạch buổi học</span>
                  </button>
                </div>
              )}
            </div>

            {/* Editable Next-Session Plan Form (AI-suggested or Manual) */}
            {isTutor && sessionPlanOpen && (
              <form
                onSubmit={handleSaveNextSessionPlan}
                className="mt-5 space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-indigo-950">
                        {sessionPlanForm.generated_by_ai
                          ? 'Kế hoạch buổi học tiếp theo do AI gợi ý (Có thể chỉnh sửa)'
                          : 'Tự soạn kế hoạch buổi học sắp tới'}
                      </h3>
                      <p className="text-[11px] text-slate-600">
                        Sau khi lưu, Phụ huynh / Học sinh có thể xem trước chủ đề, kiến thức trọng
                        tâm và bài tập rèn luyện ngay trong tab Tiến độ học tập.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSessionPlanOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                    aria-label="Đóng khung soạn kế hoạch"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Buổi / Mục số *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={sessionPlanForm.session_number}
                      onChange={(e) =>
                        setSessionPlanForm((f) => ({
                          ...f,
                          session_number: Number(e.target.value) || 1,
                        }))
                      }
                      className="input-field bg-white"
                      required
                    />
                  </div>
                  <div className="sm:col-span-9">
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Chủ đề buổi học *
                    </label>
                    <input
                      type="text"
                      value={sessionPlanForm.session_title}
                      onChange={(e) =>
                        setSessionPlanForm((f) => ({ ...f, session_title: e.target.value }))
                      }
                      placeholder="VD: Ôn tập Cực trị hàm số & Luyện bài tập vận dụng chứa tham số m"
                      className="input-field bg-white"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Kiến thức trọng tâm cần dạy / ôn lại *
                    </label>
                    <textarea
                      rows={4}
                      value={sessionPlanForm.key_concepts}
                      onChange={(e) =>
                        setSessionPlanForm((f) => ({ ...f, key_concepts: e.target.value }))
                      }
                      placeholder="- Hệ thống lại các công thức cốt lõi...&#10;- Tháo gỡ lỗi sai của buổi học trước..."
                      className="input-field bg-white text-xs leading-relaxed"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                      Bài tập rèn luyện *
                    </label>
                    <textarea
                      rows={4}
                      value={sessionPlanForm.practice_exercises}
                      onChange={(e) =>
                        setSessionPlanForm((f) => ({ ...f, practice_exercises: e.target.value }))
                      }
                      placeholder="- 10 câu trắc nghiệm củng cố tại lớp...&#10;- 03 bài tập tự luyện về nhà..."
                      className="input-field bg-white text-xs leading-relaxed"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Lời dặn chuẩn bị trước buổi học cho Học sinh (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={sessionPlanForm.tutor_note}
                    onChange={(e) =>
                      setSessionPlanForm((f) => ({ ...f, tutor_note: e.target.value }))
                    }
                    placeholder="VD: Em chuẩn bị sẵn máy tính cầm tay và xem trước phiếu bài tập câu 1–5 nhé!"
                    className="input-field bg-white text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setSessionPlanOpen(false)}
                    className="btn-secondary text-xs"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={savingSessionPlan}
                    className="btn-primary text-xs"
                  >
                    <Save className="h-4 w-4" />
                    <span>
                      {savingSessionPlan
                        ? 'Đang lưu kế hoạch...'
                        : 'Lưu kế hoạch để Phụ huynh / Học sinh xem trước'}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* Overall Progress Bar */}
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-slate-700">
                  Số buổi đã hoàn thành theo kế hoạch:{' '}
                  <span className="text-indigo-700">
                    {stats.completed_milestones || 0} / {stats.total_milestones || 0} buổi đã lập
                  </span>
                </span>
                <span className="text-sm font-extrabold text-emerald-600">
                  {stats.progress_percent || 0}%
                </span>
              </div>
              <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500 transition-all duration-500"
                  style={{ width: `${stats.progress_percent || 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Vertical Timeline */}
          {milestones.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="mx-auto mt-3 max-w-lg text-sm font-medium leading-relaxed text-slate-600">
                Chưa có kế hoạch buổi học nào. Gia sư hãy bấm &apos;Gợi ý kế hoạch buổi học tiếp
                theo (AI)&apos; để chuẩn bị nội dung cho buổi dạy sắp tới.
              </p>
            </div>
          ) : (
            <div className="relative pl-12 sm:pl-14">
              {/* Vertical Connecting Rail */}
              <div
                aria-hidden="true"
                className="absolute bottom-6 left-5 top-6 w-0.5 bg-gradient-to-b from-emerald-400 via-indigo-300 to-slate-200 sm:left-6"
              />

              <div className="space-y-6">
                {milestones.map((m) => {
                  const edit = milestoneEdits[m.id] || {
                    status: m.status,
                    tutor_note: m.tutor_note || '',
                  };
                  const isDone = m.status === 'COMPLETED';
                  const isActive = m.status === 'IN_PROGRESS';

                  return (
                    <div key={m.id} className="relative">
                      {/* Status Node on Rail */}
                      <div
                        className={`absolute -left-12 top-5 flex h-10 w-10 items-center justify-center rounded-full border-2 font-bold shadow-sm sm:-left-14 sm:h-12 sm:w-12 ${
                          isDone
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : isActive
                              ? 'border-indigo-600 bg-indigo-600 text-white ring-4 ring-indigo-100'
                              : 'border-slate-300 bg-white text-slate-500'
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-5 w-5" />
                        ) : isActive ? (
                          <Play className="h-4 w-4 fill-white" />
                        ) : (
                          <span className="text-xs font-extrabold">B{m.week_number}</span>
                        )}
                      </div>

                      {/* Milestone / Session Plan Card */}
                      <div
                        className={`card p-6 ${
                          isActive
                            ? 'border-indigo-300 ring-1 ring-indigo-100'
                            : isDone
                              ? 'border-emerald-200/80'
                              : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                                Buổi {m.week_number}
                              </span>
                              <StatusBadge status={m.status} />
                            </div>
                            <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                              {m.topic_title}
                            </h3>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                              {m.objectives}
                            </p>
                          </div>

                          {isTutor && !isDone && (
                            <button
                              type="button"
                              disabled={savingMilestoneId === m.id}
                              onClick={() => handleQuickCompleteMilestone(m)}
                              className="btn-success shrink-0 px-3 py-1.5 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Hoàn thành</span>
                            </button>
                          )}
                        </div>

                        {m.tutor_note && !isTutor && (
                          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-indigo-950">
                            <strong className="text-indigo-700">Ghi chú của gia sư:</strong>{' '}
                            {m.tutor_note}
                          </div>
                        )}

                        {isTutor && (
                          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-12">
                            <div className="sm:col-span-3">
                              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                                Trạng thái buổi học
                              </label>
                              <select
                                value={edit.status}
                                onChange={(e) =>
                                  setMilestoneEdits((prev) => ({
                                    ...prev,
                                    [m.id]: { ...edit, status: e.target.value },
                                  }))
                                }
                                className="input-field py-2 text-xs"
                              >
                                <option value="PENDING">Chưa học</option>
                                <option value="IN_PROGRESS">Đang triển khai</option>
                                <option value="COMPLETED">Hoàn thành</option>
                              </select>
                            </div>
                            <div className="sm:col-span-7">
                              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                                Ghi chú gửi Phụ huynh / Học sinh
                              </label>
                              <input
                                type="text"
                                value={edit.tutor_note}
                                onChange={(e) =>
                                  setMilestoneEdits((prev) => ({
                                    ...prev,
                                    [m.id]: { ...edit, tutor_note: e.target.value },
                                  }))
                                }
                                placeholder="Ghi nhận mức độ tiếp thu và dặn dò bài tập..."
                                className="input-field py-2 text-xs"
                              />
                            </div>
                            <div className="flex items-end sm:col-span-2">
                              <button
                                type="button"
                                disabled={savingMilestoneId === m.id}
                                onClick={() => handleSaveMilestone(m.id)}
                                className="btn-primary w-full py-2 text-xs"
                              >
                                <Save className="h-3.5 w-3.5" />
                                {savingMilestoneId === m.id ? 'Lưu...' : 'Cập nhật'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ATTENDANCE TABLE & TUITION STATEMENT */}
      {activeTab === 'attendance' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {isTutor && (
              <form onSubmit={handleCreateAttendance} className="card space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <PlusCircle className="h-5 w-5 text-indigo-600" />
                    <span>Tạo phiếu Điểm danh buổi dạy mới</span>
                  </h2>
                  {selectedScheduleSlot && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        selectedScheduleSlot.mode === 'APPROVED_MAKEUP'
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-700'
                          : selectedScheduleSlot.mode === 'MAKEUP'
                            ? 'border border-amber-200 bg-amber-50 text-amber-700'
                            : 'border border-indigo-200 bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {selectedScheduleSlot.mode === 'APPROVED_MAKEUP'
                        ? 'Học bù đã chốt:'
                        : selectedScheduleSlot.mode === 'MAKEUP'
                          ? 'Dạy bù:'
                          : 'Đúng lịch:'}{' '}
                      {getSlotInfo(selectedScheduleSlot).dayLabel} •{' '}
                      {getSlotInfo(selectedScheduleSlot).shiftLabel}
                    </span>
                  )}
                </div>

                {/* Quick-Select Agreed Weekly Schedule Buttons */}
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                      <CalendarClock className="h-4 w-4 text-indigo-600" />
                      Đúng lịch học đã chốt với Học sinh
                    </span>
                  </div>

                  {chronologicalAgreedSchedules.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {chronologicalAgreedSchedules.map((slot) => {
                        const info = getSlotInfo(slot);
                        const upcomingDateKey = slot.upcomingDateKey;
                        const isTodaySlot = upcomingDateKey === todayDateKey;
                        const alreadyLogged = loggedDateKeySet.has(upcomingDateKey);
                        const isPicked =
                          selectedScheduleSlot?.mode === 'AGREED' &&
                          selectedScheduleSlot?.day_of_week === Number(slot.day_of_week) &&
                          selectedScheduleSlot?.shift === slot.shift &&
                          attendanceForm.session_date === upcomingDateKey;

                        return (
                          <button
                            key={`${slot.day_of_week}-${slot.shift}`}
                            type="button"
                            onClick={() => handleQuickSelectSchedule(slot, 'AGREED')}
                            className={`inline-flex flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all ${
                              isPicked
                                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                                : alreadyLogged
                                  ? 'border-slate-200 bg-slate-100/80 text-slate-500 hover:border-indigo-300'
                                  : 'border-indigo-200 bg-white text-slate-800 hover:border-indigo-500 hover:bg-indigo-50'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 text-xs font-bold">
                              <span>
                                {info.dayLabel} • {info.shiftLabel}
                              </span>
                              {isTodaySlot && !alreadyLogged && (
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    isPicked
                                      ? 'bg-white/20 text-white'
                                      : 'bg-indigo-100 text-indigo-700'
                                  }`}
                                >
                                  Hôm nay
                                </span>
                              )}
                              {alreadyLogged && (
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    isPicked
                                      ? 'bg-white/20 text-white'
                                      : 'bg-emerald-100 text-emerald-700'
                                  }`}
                                >
                                  Đã điểm danh
                                </span>
                              )}
                            </span>
                            <span
                              className={`mt-0.5 text-[11px] ${
                                isPicked ? 'text-indigo-100' : 'text-slate-400'
                              }`}
                            >
                              {isTodaySlot ? 'Hôm nay' : 'Sắp tới'}: {formatDateVN(upcomingDateKey)}
                              {info.shiftTime ? ` (${info.shiftTime})` : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Lớp chưa có lịch cố định — bạn có thể chọn ngày giảng dạy trực tiếp ở ô bên
                      dưới.
                    </p>
                  )}

                  {/* Approved Makeup Sessions Quick-Select in Tutor Attendance Form */}
                  {approvedScheduleChanges.length > 0 && (
                    <div className="mt-3.5 border-t border-indigo-100 pt-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                        <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
                        Lịch học bù đã chốt (gợi ý điểm danh)
                      </span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {approvedScheduleChanges.map((change) => {
                          const dateKey = toLocalDateKey(change.makeup_date);
                          const makeupDay = getDayOfWeekFromDateKey(dateKey);
                          const info = getSlotInfo({
                            day_of_week: makeupDay,
                            shift: change.makeup_shift,
                          });
                          const alreadyLogged = loggedDateKeySet.has(dateKey);
                          const isPicked =
                            selectedScheduleSlot?.mode === 'APPROVED_MAKEUP' &&
                            selectedScheduleSlot?.changeId === change.id &&
                            attendanceForm.session_date === dateKey;

                          return (
                            <button
                              key={`attend-makeup-${change.id}`}
                              type="button"
                              onClick={() => handleQuickSelectApprovedMakeup(change)}
                              className={`inline-flex flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all ${
                                isPicked
                                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                                  : alreadyLogged
                                    ? 'border-slate-200 bg-slate-100/80 text-slate-500 hover:border-emerald-300'
                                    : 'border-emerald-300 bg-emerald-50/80 text-emerald-950 hover:border-emerald-500 hover:bg-emerald-100/70'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 text-xs font-bold">
                                <span>
                                  Học bù: {info.dayLabel}, {formatDateVN(change.makeup_date)} •{' '}
                                  {info.shiftLabel}
                                </span>
                                {alreadyLogged && (
                                  <span
                                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                      isPicked
                                        ? 'bg-white/20 text-white'
                                        : 'bg-emerald-200 text-emerald-800'
                                    }`}
                                  >
                                    Đã điểm danh
                                  </span>
                                )}
                              </span>
                              <span
                                className={`mt-0.5 text-[11px] ${
                                  isPicked ? 'text-emerald-100' : 'text-emerald-700/80'
                                }`}
                              >
                                Bù cho buổi nghỉ ngày {formatDateVN(change.original_date)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Ngày giảng dạy
                    </label>
                    <input
                      type="date"
                      value={attendanceForm.session_date}
                      onChange={(e) => {
                        setAttendanceForm((f) => ({ ...f, session_date: e.target.value }));
                        setSelectedScheduleSlot(null);
                      }}
                      className={`input-field ${
                        isDuplicateSessionDate
                          ? 'border-rose-400 bg-rose-50/50 focus:border-rose-500'
                          : ''
                      }`}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Thời lượng (giờ)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="5"
                      value={attendanceForm.duration_hours}
                      onChange={(e) =>
                        setAttendanceForm((f) => ({
                          ...f,
                          duration_hours: Number(e.target.value),
                        }))
                      }
                      className="input-field"
                      required
                    />
                  </div>
                </div>

                {isDuplicateSessionDate && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>
                      Ngày <strong>{formatDateVN(attendanceForm.session_date)}</strong> đã có phiếu
                      điểm danh cho lớp này. Vui lòng chọn một ngày khác để tránh trùng lặp.
                    </span>
                  </div>
                )}

                {/* Trạng thái tính phí của phiếu điểm danh theo giai đoạn lớp học */}
                {classData.status === 'TRIAL' ? (
                  !classData.trial_confirmed ? (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        Vui lòng bấm <strong>"Xác nhận lịch dạy thử"</strong> ở đầu trang trước khi
                        tạo phiếu điểm danh buổi học thử.
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <strong className="text-emerald-800">
                          Buổi học thử (Tự động gắn nhãn Học thử)
                        </strong>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-700">
                          Vì lớp đang ở giai đoạn <strong>Học thử</strong>, phiếu điểm danh này sẽ
                          được ghi nhận riêng để Phụ huynh / Học sinh xác nhận trước khi chốt mở lớp
                          chính thức.
                        </p>
                      </div>
                    </div>
                  )
                ) : (
                  <p className="text-[11px] font-medium text-slate-500">
                    • Lớp đang ở trạng thái <strong>Đang học chính thức</strong>: Phiếu điểm danh
                    sẽ được cộng vào tổng số buổi thực học sau khi Phụ huynh / Học sinh xác nhận.
                  </p>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nội dung bài dạy *
                  </label>
                  <textarea
                    rows={3}
                    value={attendanceForm.lesson_content}
                    onChange={(e) =>
                      setAttendanceForm((f) => ({ ...f, lesson_content: e.target.value }))
                    }
                    placeholder="Ghi rõ chuyên đề đã giảng và số lượng bài tập thực hành..."
                    className="input-field"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={
                    creatingLog ||
                    isDuplicateSessionDate ||
                    (classData.status === 'TRIAL' && !classData.trial_confirmed)
                  }
                  className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <PlusCircle className="h-4 w-4" />
                  {creatingLog ? 'Đang gửi phiếu...' : 'Gửi phiếu điểm danh cho Học sinh'}
                </button>
              </form>
            )}

            <div className="card p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Bảng lịch sử điểm danh buổi học ({logs.length})
                </h2>
              </div>

              {logs.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Chưa có phiếu điểm danh buổi học nào.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-bold">Ngày &amp; Giờ</th>
                        <th className="px-4 py-3 font-bold">Nội dung bài dạy</th>
                        <th className="px-4 py-3 font-bold">Trạng thái</th>
                        {isStudent && <th className="px-4 py-3 text-right font-bold">Thao tác</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {logs.map((log) => (
                        <tr key={log.id} className="align-top hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                              <Clock className="h-3.5 w-3.5 text-indigo-600" />
                              {formatDateVN(log.session_date)}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {log.duration_hours} giờ
                            </div>
                            {log.is_trial && (
                              <span className="mt-1.5 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                Buổi học thử • Miễn phí
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-700">
                            <p>
                              <strong className="text-slate-900">Bài dạy:</strong>{' '}
                              {log.lesson_content}
                            </p>
                            {log.student_progress && log.student_progress.trim() && (
                              <p className="mt-1">
                                <strong className="text-slate-900">Nhận xét:</strong>{' '}
                                {log.student_progress}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">
                            <StatusBadge status={log.status} />
                          </td>
                          {isStudent && (
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              {log.status === 'PENDING_CONFIRM' ? (
                                <div className="flex flex-col items-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmAttendance(log.id, 'CONFIRMED')}
                                    className="btn-success px-3 py-1.5 text-xs"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Xác nhận
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmAttendance(log.id, 'DISPUTED')}
                                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                                  >
                                    <AlertTriangle className="h-3 w-3" />
                                    Đối soát
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">Đã xử lý</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Thống kê Điểm danh & Số buổi thực học (Không tính tổng tiền) */}
          <div className="lg:col-span-4">
            <div className="card sticky top-24 p-6">
              <div className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CalendarCheck2 className="h-5 w-5" />
                </div>
                <span>Thống kê Điểm danh &amp; Số buổi thực học</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Theo dõi minh bạch số buổi dạy thực tế của lớp học dựa trên xác nhận hai chiều giữa
                Gia sư và Phụ huynh / Học sinh.
              </p>

              <div className="mt-5 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Tổng số buổi đã ghi nhận:</span>
                  <span className="font-bold text-slate-900">{logs.length} buổi</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">
                    Số buổi đã được Phụ huynh / Học sinh xác nhận:
                  </span>
                  <span className="shrink-0 font-extrabold text-emerald-700">
                    {stats.confirmed_sessions || 0} buổi
                  </span>
                </div>
                {trialSessionsCount > 0 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">Trong đó buổi học thử:</span>
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                      {trialSessionsCount} buổi
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Số buổi chờ xác nhận:</span>
                  <span className="font-bold text-amber-600">
                    {stats.pending_sessions || 0} buổi
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Tổng giờ đã xác nhận:</span>
                  <span className="font-bold text-slate-800">
                    {stats.total_confirmed_hours || 0} giờ
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs">
                  <span className="text-slate-500">Học phí tham khảo / buổi:</span>
                  <span className="font-bold text-indigo-700">
                    {formatCurrencyVND(classData.rate_per_session)}
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-indigo-950">
                <strong>Lưu ý đối soát:</strong> Hai bên tự đối soát và thanh toán trực tiếp dựa
                trên số buổi đã xác nhận.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PERIODIC & FINAL REVIEWS */}
      {activeTab === 'reviews' && (
        <div
          ref={reviewSectionRef}
          className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Left: Submit Periodic or Final Review Form */}
          <div className="card p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {isStudent ? 'Phiếu đánh giá gia sư' : 'Phiếu đánh giá học sinh'}
              </h2>
              {eligibility.my_reviews_count > 0 && (
                <span className="whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                  Đã gửi {eligibility.my_reviews_count} lần
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Bạn có thể gửi đánh giá định kỳ theo từng đợt/tháng ngay khi lớp đang học (ACTIVE) và
              gửi thêm phiếu đánh giá tổng kết khóa học.
            </p>

            {!eligibility.can_review ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <Lock className="mb-1.5 h-5 w-5 text-amber-600" />
                <strong>Tính năng đánh giá đang tạm khóa</strong>
                <p className="mt-1 text-xs leading-relaxed">
                  {classData.status === 'CANCELLED'
                    ? 'Lớp học đã bị hủy nên không thể gửi thêm đánh giá.'
                    : `Để đảm bảo uy tín, hệ thống yêu cầu lớp học có ít nhất 1 buổi điểm danh đã xác nhận (hiện có: ${eligibility.confirmed_sessions_count || 0} buổi).`}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="mt-5 space-y-4">
                {/* Review Type Toggle */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Hình thức đánh giá
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        setReviewForm((f) => ({
                          ...f,
                          review_type: 'PERIODIC',
                          period_label:
                            f.period_label === 'Tổng kết khóa học' ? '' : f.period_label,
                        }))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                        reviewForm.review_type === 'PERIODIC'
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>Đánh giá định kỳ</span>
                    </button>

                    <button
                      type="button"
                      disabled={!eligibility.can_submit_final}
                      onClick={() =>
                        setReviewForm((f) => ({
                          ...f,
                          review_type: 'FINAL',
                          period_label: 'Tổng kết khóa học',
                        }))
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        reviewForm.review_type === 'FINAL'
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                      }`}
                    >
                      <Award className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {eligibility.has_final_review ? 'Đã tổng kết' : 'Tổng kết khóa học'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Period Label */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Tên đợt / Kỳ đánh giá
                  </label>
                  <input
                    type="text"
                    value={reviewForm.period_label}
                    onChange={(e) =>
                      setReviewForm((f) => ({ ...f, period_label: e.target.value }))
                    }
                    placeholder={
                      reviewForm.review_type === 'FINAL'
                        ? 'Tổng kết khóa học'
                        : `Định kỳ đợt ${(eligibility.my_periodic_count || 0) + 1} — Tháng ${
                            new Date().getMonth() + 1
                          }/${new Date().getFullYear()}`
                    }
                    className="input-field py-2 text-xs"
                  />
                  {reviewForm.review_type === 'PERIODIC' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[
                        `Tháng ${new Date().getMonth() + 1}/${new Date().getFullYear()}`,
                        'Sau 4 buổi học',
                        'Giữa học kỳ',
                        'Cuối học kỳ',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setReviewForm((f) => ({
                              ...f,
                              period_label: `Định kỳ — ${preset}`,
                            }))
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Star Rating */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Mức độ hài lòng (1 – 5 sao)
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                        className="p-1 transition hover:scale-110"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            star <= reviewForm.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-bold text-amber-600">
                      {reviewForm.rating}/5 sao
                    </span>
                  </div>
                </div>

                {/* Comment */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nhận xét chi tiết *
                  </label>
                  <textarea
                    rows={4}
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    placeholder="Chia sẻ trải nghiệm giảng dạy, sự đúng giờ, mức độ bám sát lộ trình học tập và tiến bộ qua đợt học này..."
                    className="input-field"
                    required
                  />
                </div>

                <button type="submit" disabled={submittingReview} className="btn-primary w-full">
                  <Star className="h-4 w-4" />
                  {submittingReview
                    ? 'Đang gửi phiếu đánh giá...'
                    : reviewForm.review_type === 'FINAL'
                      ? 'Gửi đánh giá tổng kết khóa học'
                      : 'Gửi đánh giá định kỳ'}
                </button>
              </form>
            )}
          </div>

          {/* Right: Periodic & Final Review History */}
          <div className="card p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Lịch sử các lần đánh giá định kỳ &amp; tổng kết
                  </h2>
                  <p className="text-xs text-slate-500">
                    Theo dõi xuyên suốt chất lượng giảng dạy và sự tiến bộ của lớp học
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
                  Định kỳ: {eligibility.total_periodic_reviews || 0}
                </span>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">
                  Tổng kết: {eligibility.total_final_reviews || 0}
                </span>
              </div>
            </div>

            {!classData.reviews || classData.reviews.length === 0 ? (
              <div className="py-12 text-center">
                <Star className="mx-auto h-10 w-10 text-slate-200" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Chưa có phiếu đánh giá định kỳ nào cho lớp học này
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Sau khi xác nhận ít nhất 1 buổi học, bạn có thể gửi đánh giá định kỳ đầu tiên ở
                  cột bên trái.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {classData.reviews.map((rev, index) => {
                  const isFinal = rev.review_type === 'FINAL';
                  const roundNumber = classData.reviews.length - index;
                  return (
                    <div
                      key={rev.id}
                      className={`rounded-2xl border p-5 transition-all ${
                        isFinal
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200/80 bg-slate-50/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                isFinal
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              {isFinal ? (
                                <>
                                  <Award className="h-3 w-3" /> Tổng kết khóa học
                                </>
                              ) : (
                                <>
                                  <Calendar className="h-3 w-3" />{' '}
                                  {rev.period_label || `Đánh giá định kỳ lần ${roundNumber}`}
                                </>
                              )}
                            </span>
                            <span className="text-xs text-slate-400">
                              • {formatDateVN(rev.created_at)}
                            </span>
                          </div>

                          <p className="mt-2 text-sm font-bold text-slate-900">
                            {rev.reviewer?.full_name}{' '}
                            <span className="font-normal text-slate-400">
                              → {rev.reviewee?.full_name}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{rev.comment}</p>

                      {rev.reviewer_id !== user?.id && (
                        <button
                          type="button"
                          onClick={() =>
                            setReportModal({ open: true, reviewId: rev.id, reason: '' })
                          }
                          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition hover:text-rose-600"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          Báo cáo vi phạm
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Xác nhận Chốt mở lớp chính thức (Bước 2 -> ACTIVE) */}
      {officialModalOpen && (
        <div
          onClick={() => setOfficialModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Chốt mở lớp học chính thức?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOfficialModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-600">
              Bạn xác nhận đã hoàn tất giai đoạn <strong>Học thử</strong> và muốn chuyển lớp{' '}
              <strong>
                {classData.subject} — {classData.grade_level}
              </strong>{' '}
              sang trạng thái <strong>Đang học chính thức</strong>?
            </p>
            <p className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5 text-xs text-indigo-900">
              Sau khi chuyển sang học chính thức, các buổi điểm danh tiếp theo sẽ được tính vào bảng
              kê học phí theo đơn giá{' '}
              <strong>{formatCurrencyVND(classData.rate_per_session)}/buổi</strong>.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setOfficialModalOpen(false)}
                className="btn-secondary py-2 text-xs"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={activatingOfficial}
                onClick={handleActivateOfficialClass}
                className="btn-primary py-2 text-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                {activatingOfficial ? 'Đang xử lý...' : 'Xác nhận mở lớp chính thức'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Báo vắng đột xuất & Xếp lịch học bù 2 chiều (z-50 + backdrop-blur-sm + max-h-[90vh]) */}
      {absenceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <CalendarOff className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Báo vắng đột xuất &amp; Đề xuất lịch học bù
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gửi thông báo ngay cho {isStudent ? 'Gia sư' : 'Học sinh'} xác nhận ca học bù
                    dựa trên lịch rảnh của Gia sư
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAbsenceModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAbsence} className="mt-5 space-y-5">
              {/* Step 1: Original Absent Date */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-800">
                  1. Ngày buổi học xin báo vắng *
                </label>
                <input
                  type="date"
                  value={absenceForm.original_date}
                  onChange={(e) =>
                    setAbsenceForm((f) => ({ ...f, original_date: e.target.value }))
                  }
                  className="input-field max-w-xs"
                  required
                />
                {agreedSchedules.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-400">
                      Chọn nhanh buổi sắp tới:
                    </span>
                    {agreedSchedules.map((slot) => {
                      const info = getSlotInfo(slot);
                      const nextDate = getUpcomingDatesForDayOfWeek(slot.day_of_week, 1)[0];
                      const active = absenceForm.original_date === nextDate;
                      return (
                        <button
                          key={`orig-${slot.day_of_week}-${slot.shift}`}
                          type="button"
                          onClick={() =>
                            setAbsenceForm((f) => ({ ...f, original_date: nextDate }))
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            active
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          {info.dayShort} ({formatDateVN(nextDate)})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Step 2: Reason */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-800">
                  2. Lý do báo vắng đột xuất *
                </label>
                <textarea
                  rows={2}
                  value={absenceForm.reason}
                  onChange={(e) => setAbsenceForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder={
                    isStudent
                      ? 'VD: Em có lịch kiểm tra đột xuất trên trường / Gia đình có việc bận...'
                      : 'VD: Có lịch thi kết thúc học phần tại ĐH Huế / Bận việc đột xuất...'
                  }
                  className="input-field"
                  required
                />
              </div>

              {/* Step 3: Interactive Tutor Remaining Availability Matrix */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800">
                    3. Chọn ca học bù từ Ma trận lịch rảnh của Gia sư *
                  </label>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {makeupSlotsCount} ca rảnh ngoài lịch cố định
                  </span>
                </div>

                {tutorAvailability.length === 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
                    Gia sư chưa thiết lập Ma trận lịch rảnh trên hệ thống nên chưa thể tự động đối
                    chiếu ca học bù. Gia sư vui lòng cập nhật lịch rảnh trong mục "Lịch rảnh" trước.
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                      <table className="w-full min-w-[520px] border-collapse text-center text-[11px]">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50">
                            <th className="w-24 border-r border-slate-200 px-3 py-2.5 text-left font-bold text-slate-700">
                              Khung giờ
                            </th>
                            {DAYS_OF_WEEK.map((d) => (
                              <th
                                key={d.value}
                                className="border-r border-slate-200 px-1.5 py-2.5 font-bold text-slate-700 last:border-r-0"
                              >
                                {d.short}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {SHIFTS.map((shift) => (
                            <tr key={shift.value}>
                              <td className="border-r border-slate-200 px-3 py-2 text-left">
                                <div className="font-bold text-slate-800">{shift.label}</div>
                                <div className="text-[10px] text-slate-400">{shift.time}</div>
                              </td>
                              {DAYS_OF_WEEK.map((d) => {
                                const slotKey = `${d.value}-${shift.value}`;
                                const isTutorFree = tutorAvailKeySet.has(slotKey);
                                const isFixedClassSlot = agreedKeySet.has(slotKey);
                                const isPicked =
                                  selectedMakeupDay === d.value &&
                                  absenceForm.makeup_shift === shift.value;

                                if (!isTutorFree) {
                                  return (
                                    <td
                                      key={slotKey}
                                      className="border-r border-slate-200 p-1.5 last:border-r-0"
                                    >
                                      <span className="flex h-9 w-full items-center justify-center rounded-lg bg-slate-100/80 text-[10px] text-slate-300">
                                        Bận
                                      </span>
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={slotKey}
                                    className="border-r border-slate-200 p-1.5 last:border-r-0"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePickMakeupMatrixSlot(d.value, shift.value)
                                      }
                                      className={`flex h-9 w-full items-center justify-center rounded-lg border px-1 text-[10px] font-bold transition-all ${
                                        isPicked
                                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-200'
                                          : isFixedClassSlot
                                            ? 'border-indigo-200 bg-indigo-50/70 text-indigo-500 hover:border-indigo-400 hover:bg-indigo-100'
                                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700'
                                      }`}
                                      title={
                                        isFixedClassSlot
                                          ? `${d.label} - Buổi ${shift.label} (Trùng lịch cố định của lớp)`
                                          : `Chọn học bù: ${d.label} - Buổi ${shift.label}`
                                      }
                                    >
                                      {isPicked
                                        ? 'Đã chọn'
                                        : isFixedClassSlot
                                          ? 'Lịch lớp'
                                          : 'Rảnh'}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded border border-indigo-600 bg-indigo-600" />
                        <strong className="text-slate-700">Ca bù đang chọn</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded border border-emerald-300 bg-emerald-50" />
                        <span>Ca rảnh trống (ưu tiên chọn bù)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded border border-indigo-200 bg-indigo-50" />
                        <span>Trùng lịch cố định của lớp</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded border border-slate-200 bg-slate-100" />
                        <span>Gia sư bận</span>
                      </span>
                    </div>

                    {/* Auto-filled Makeup Date & Shift controls */}
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-700">
                            Ngày học bù đề xuất *
                          </label>
                          <input
                            type="date"
                            value={absenceForm.makeup_date}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setAbsenceForm((f) => ({ ...f, makeup_date: nextVal }));
                              setSelectedMakeupDay(getDayOfWeekFromDateKey(nextVal));
                            }}
                            className="input-field py-2 text-xs"
                            required
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-700">
                            Ca học bù đề xuất *
                          </label>
                          <select
                            value={absenceForm.makeup_shift}
                            onChange={(e) =>
                              setAbsenceForm((f) => ({ ...f, makeup_shift: e.target.value }))
                            }
                            className="input-field py-2 text-xs"
                            required
                          >
                            <option value="">-- Chọn ca rảnh ở bảng trên --</option>
                            {SHIFTS.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label} ({s.time})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {selectedMakeupDay && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-medium text-slate-500">
                            Các ngày{' '}
                            {DAYS_OF_WEEK.find((d) => d.value === selectedMakeupDay)?.label} sắp
                            tới:
                          </span>
                          {getUpcomingDatesForDayOfWeek(selectedMakeupDay, 3).map((dKey) => (
                            <button
                              key={dKey}
                              type="button"
                              onClick={() =>
                                setAbsenceForm((f) => ({ ...f, makeup_date: dKey }))
                              }
                              className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-bold transition ${
                                absenceForm.makeup_date === dKey
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                              }`}
                            >
                              {formatDateVN(dKey)}
                            </button>
                          ))}
                        </div>
                      )}

                      {absenceForm.makeup_date && absenceForm.makeup_shift && (
                        <div
                          className={`mt-2.5 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                            isSelectedMakeupValid
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isSelectedMakeupValid ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Hợp lệ: Đúng lịch rảnh của Gia sư (
                                {
                                  getSlotInfo({
                                    day_of_week: absenceMakeupDayCheck,
                                    shift: absenceForm.makeup_shift,
                                  }).dayLabel
                                }
                                , {formatDateVN(absenceForm.makeup_date)} • Buổi{' '}
                                {
                                  getSlotInfo({
                                    day_of_week: absenceMakeupDayCheck,
                                    shift: absenceForm.makeup_shift,
                                  }).shiftLabel
                                }
                                )
                              </span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                Ngày và ca học bù này không nằm trong Ma trận lịch rảnh của Gia sư.
                                Vui lòng bấm chọn một ô màu xanh trên bảng.
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setAbsenceModalOpen(false)}
                  className="btn-secondary py-2 text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={
                    submittingAbsence ||
                    tutorAvailability.length === 0 ||
                    !isSelectedMakeupValid
                  }
                  className="btn-primary py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  {submittingAbsence ? 'Đang gửi đề xuất...' : 'Gửi yêu cầu báo vắng & học bù'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Đề xuất Điều chỉnh mức học phí tham khảo dành cho Gia sư */}
      {rateModalOpen && (
        <div
          onClick={() => setRateModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Điều chỉnh mức học phí tham khảo
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Gửi đề xuất để Phụ huynh / Học sinh xác nhận công khai trong lớp
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRateModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRateProposal} className="mt-4 space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-600">Mức học phí tham khảo hiện tại:</span>
                <strong className="text-sm font-extrabold text-slate-900">
                  {formatCurrencyVND(classData.rate_per_session)}/buổi
                </strong>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Mức học phí tham khảo mới (VNĐ/buổi) *
                </label>
                <div className="relative">
                  <Wallet className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    min={50000}
                    max={5000000}
                    step={5000}
                    value={rateForm.proposed_rate}
                    onChange={(e) =>
                      setRateForm((prev) => ({ ...prev, proposed_rate: e.target.value }))
                    }
                    className="input-field pl-9 font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Ghi chú lý do điều chỉnh *
                </label>
                <textarea
                  rows={3}
                  value={rateForm.reason}
                  onChange={(e) => setRateForm((prev) => ({ ...prev, reason: e.target.value }))}
                  placeholder="VD: Tăng thời lượng luyện đề thi THPT từ 1,5 giờ lên 2 giờ/buổi theo thỏa thuận với gia đình..."
                  className="input-field"
                  required
                />
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                  Hệ thống sẽ gửi thông báo cho Phụ huynh / Học sinh. Sau khi được xác nhận, mức
                  học phí mới sẽ được cập nhật và lưu một dòng xác nhận trong khung chat lớp.
                </p>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setRateModalOpen(false)}
                  className="btn-secondary py-2 text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingRateProposal}
                  className="btn-primary py-2 text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{submittingRateProposal ? 'Đang gửi đề xuất...' : 'Gửi đề xuất điều chỉnh'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Báo cáo Đánh giá (z-50 + backdrop-blur-sm + max-h-[90vh]) */}
      {reportModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Báo cáo đánh giá vi phạm</h3>
              <button
                type="button"
                onClick={() => setReportModal({ open: false, reviewId: null, reason: '' })}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmReport} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Lý do báo cáo gửi Quản trị viên *
                </label>
                <textarea
                  rows={3}
                  value={reportModal.reason}
                  onChange={(e) =>
                    setReportModal((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  placeholder="Mô tả nội dung không phù hợp hoặc sai sự thật..."
                  className="input-field"
                  required
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setReportModal({ open: false, reviewId: null, reason: '' })}
                  className="btn-secondary py-2 text-xs"
                >
                  Hủy
                </button>
                <button type="submit" disabled={reporting} className="btn-danger py-2 text-xs">
                  {reporting ? 'Đang gửi...' : 'Gửi báo cáo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

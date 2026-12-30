import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Upload,
  Save,
  ShieldCheck,
  AlertTriangle,
  FileImage,
  Maximize2,
  X,
  Camera,
  CheckCircle2,
  Clock,
  Mail,
  GraduationCap,
  IdCard,
  ArrowDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import VerifiedBadge from '../../components/VerifiedBadge';
import TutorAvatar from '../../components/TutorAvatar';
import {
  HUE_UNIVERSITIES,
  HUE_WARDS,
  PRIMARY_SUBJECTS,
  OTHER_SUBJECTS_LABEL,
  SUBJECTS,
  OTHER_SUBJECT_SUGGESTIONS,
  GRADE_LEVELS,
} from '../../constants/hueData';

export default function TutorProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [verificationStatus, setVerificationStatus] = useState('UNVERIFIED');
  const [rejectReason, setRejectReason] = useState('');
  const [isGoogleLinked, setIsGoogleLinked] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);
  const [cardPreviewUrl, setCardPreviewUrl] = useState(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [customOtherSubject, setCustomOtherSubject] = useState('');
  const studentCardSectionRef = useRef(null);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    student_code: '',
    student_email: '',
    university: HUE_UNIVERSITIES[0],
    major: '',
    subjects: [],
    grade_levels: [],
    wards: [],
    hourly_rate: 150000,
    bio: '',
  });

  const fetchCardBlob = useCallback(async () => {
    try {
      const res = await axiosClient.get('/tutors/me/student-card', { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      setCardPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return blobUrl;
      });
    } catch {
      setCardPreviewUrl(null);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/tutors/me/profile');
      const p = res.data.data;
      setVerificationStatus(p.verification_status);
      setRejectReason(p.reject_reason || '');
      setIsGoogleLinked(Boolean(p.is_google_linked));
      setAccountEmail(p.user?.email || '');
      setAvatarUrl(p.avatar_url || '');
      setForm({
        full_name: p.user?.full_name || '',
        phone: p.user?.phone || '',
        student_code: p.student_code || '',
        student_email: p.student_email || '',
        university: p.university || HUE_UNIVERSITIES[0],
        major: p.major || '',
        subjects: p.subjects || [],
        grade_levels: p.grade_levels || [],
        wards: p.wards || [],
        hourly_rate: p.hourly_rate || 150000,
        bio: p.bio || '',
      });
      if (p.has_student_card) {
        fetchCardBlob();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải hồ sơ gia sư.');
    } finally {
      setLoading(false);
    }
  }, [fetchCardBlob]);

  useEffect(() => {
    loadProfile();
    return () => {
      if (cardPreviewUrl) URL.revokeObjectURL(cardPreviewUrl);
    };
  }, [loadProfile]);

  const hasOtherSubjects = form.subjects.some((s) => !PRIMARY_SUBJECTS.includes(s));
  const specificOtherSubjects = form.subjects.filter(
    (s) => !PRIMARY_SUBJECTS.includes(s) && s !== OTHER_SUBJECTS_LABEL
  );

  const toggleSubjectGroup = (group) => {
    if (group === OTHER_SUBJECTS_LABEL) {
      setForm((prev) => {
        const currentlyHasOther = prev.subjects.some((s) => !PRIMARY_SUBJECTS.includes(s));
        if (currentlyHasOther) {
          return {
            ...prev,
            subjects: prev.subjects.filter((s) => PRIMARY_SUBJECTS.includes(s)),
          };
        }
        return {
          ...prev,
          subjects: [...prev.subjects, OTHER_SUBJECTS_LABEL],
        };
      });
      return;
    }
    toggleMulti('subjects', group);
  };

  const toggleSpecificOtherSubject = (subjName) => {
    const clean = subjName.trim();
    if (!clean || PRIMARY_SUBJECTS.includes(clean)) return;
    setForm((prev) => {
      const exists = prev.subjects.includes(clean);
      let next;
      if (exists) {
        next = prev.subjects.filter((s) => s !== clean);
        if (!next.some((s) => !PRIMARY_SUBJECTS.includes(s))) {
          next.push(OTHER_SUBJECTS_LABEL);
        }
      } else {
        next = [...prev.subjects.filter((s) => s !== OTHER_SUBJECTS_LABEL), clean];
      }
      return { ...prev, subjects: next };
    });
  };

  const handleAddCustomOtherSubject = () => {
    const clean = customOtherSubject.trim();
    if (!clean) return;
    if (PRIMARY_SUBJECTS.includes(clean)) {
      toast.error('Môn học này đã có trong 4 nhóm môn chính.');
      return;
    }
    if (!form.subjects.includes(clean)) {
      setForm((prev) => ({
        ...prev,
        subjects: [...prev.subjects.filter((s) => s !== OTHER_SUBJECTS_LABEL), clean],
      }));
    }
    setCustomOtherSubject('');
  };

  const toggleMulti = (field, value) => {
    setForm((prev) => {
      const list = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
      };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axiosClient.put('/tutors/me/profile', form);
      toast.success(res.data.message || 'Cập nhật hồ sơ gia sư thành công!');
      setVerificationStatus(res.data.data.verification_status);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu hồ sơ.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAvatar = async (e) => {
    e.preventDefault();
    if (!selectedAvatarFile) {
      toast.error('Vui lòng chọn tệp ảnh đại diện trước khi tải lên.');
      return;
    }

    const formData = new FormData();
    formData.append('avatar', selectedAvatarFile);

    setUploadingAvatar(true);
    try {
      const res = await axiosClient.post('/tutors/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAvatarUrl(res.data.data.avatar_url);
      setSelectedAvatarFile(null);
      toast.success(res.data.message || 'Cập nhật ảnh đại diện thành công!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi tải ảnh đại diện.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUploadCard = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Vui lòng chọn tệp ảnh thẻ sinh viên trước khi tải lên.');
      return;
    }

    const formData = new FormData();
    formData.append('student_card', selectedFile);
    if (form.student_code) formData.append('student_code', form.student_code);
    if (form.student_email) formData.append('student_email', form.student_email);

    setUploading(true);
    try {
      const res = await axiosClient.post('/tutors/me/student-card', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message);
      setVerificationStatus(res.data.data.verification_status);
      setRejectReason('');
      setSelectedFile(null);
      fetchCardBlob();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi tải ảnh thẻ sinh viên.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card h-96 animate-pulse p-6" />
      </div>
    );
  }

  // Đánh giá tiến độ Xác thực danh tính học thuật 3 lớp
  const effectiveEduEmail = (form.student_email || accountEmail || '').trim().toLowerCase();
  const layer1Verified = Boolean(effectiveEduEmail.endsWith('.edu.vn') || isGoogleLinked);
  const layer2Completed = Boolean(
    form.student_code.trim() && form.university.trim() && form.major.trim()
  );
  const layer3Verified = verificationStatus === 'VERIFIED';
  const layer3Pending = verificationStatus === 'PENDING';
  const layer3Rejected = verificationStatus === 'REJECTED';
  const completedLayersCount =
    (layer1Verified ? 1 : 0) + (layer2Completed ? 1 : 0) + (layer3Verified ? 1 : 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Hồ sơ Gia sư &amp; Xác thực Thẻ Sinh viên ĐH Huế
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Hoàn thiện quy trình xác thực danh tính học thuật 3 lớp để nhận huy hiệu tin cậy trên
            nền tảng.
          </p>
        </div>

        {layer3Verified ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700 shadow-sm">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Gia sư Sinh viên ĐH Huế – Đã xác thực toàn diện 3 lớp</span>
          </span>
        ) : verificationStatus === 'UNVERIFIED' && layer1Verified ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Đã xác thực Email .edu.vn (Lớp 1) • Chờ tải Thẻ SV (Lớp 3)</span>
          </span>
        ) : (
          <VerifiedBadge status={verificationStatus} />
        )}
      </div>

      {/* 3-Layer Academic Identity Verification Stepper */}
      <div className="card mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Tiến trình Xác thực Danh tính Học thuật 3 Lớp
              </h2>
              <p className="text-xs text-slate-500">
                Kết hợp xác thực Email trường cấp (.edu.vn), thông tin học vụ và đối chiếu Thẻ sinh
                viên Đại học Huế
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${
                completedLayersCount === 3
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700'
              }`}
            >
              Hoàn thành {completedLayersCount}/3 lớp
            </span>
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              completedLayersCount === 3
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-emerald-500 to-indigo-600'
            }`}
            style={{ width: `${Math.round((completedLayersCount / 3) * 100)}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Layer 1 */}
          <div
            className={`rounded-2xl border p-4 transition-all ${
              layer1Verified
                ? 'border-emerald-200 bg-emerald-50/50'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  layer1Verified
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-500'
                }`}
              >
                {layer1Verified ? <CheckCircle2 className="h-4 w-4" /> : '1'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>Lớp 1: Email học thuật .edu.vn</span>
                </div>
                {layer1Verified ? (
                  <>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Đã xác thực qua Google (.edu.vn)</span>
                    </p>
                    {effectiveEduEmail && (
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                        {effectiveEduEmail}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    Nhập email sinh viên có đuôi <strong>.edu.vn</strong> (VD: @hce.edu.vn,
                    @dhsphue.edu.vn) để kích hoạt Lớp 1.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Layer 2 */}
          <div
            className={`rounded-2xl border p-4 transition-all ${
              layer2Completed
                ? 'border-emerald-200 bg-emerald-50/50'
                : 'border-amber-200 bg-amber-50/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  layer2Completed
                    ? 'bg-emerald-600 text-white'
                    : 'border border-amber-400 bg-white text-amber-700'
                }`}
              >
                {layer2Completed ? <CheckCircle2 className="h-4 w-4" /> : '2'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>Lớp 2: MSSV &amp; Chuyên ngành</span>
                </div>
                {layer2Completed ? (
                  <>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Đã hoàn thiện thông tin học vụ</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      MSSV <strong className="font-mono">{form.student_code.toUpperCase()}</strong>{' '}
                      • {form.major}
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-xs leading-relaxed text-amber-800">
                    Vui lòng điền đầy đủ <strong>MSSV</strong>, <strong>Trường thành viên ĐH Huế</strong>{' '}
                    và <strong>Chuyên ngành</strong> ở biểu mẫu bên dưới rồi bấm Lưu.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Layer 3 */}
          <div
            className={`rounded-2xl border p-4 transition-all ${
              layer3Verified
                ? 'border-emerald-200 bg-emerald-50/60'
                : layer3Pending
                  ? 'border-amber-200 bg-amber-50/60'
                  : layer3Rejected
                    ? 'border-rose-200 bg-rose-50/60'
                    : 'border-indigo-200 bg-indigo-50/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  layer3Verified
                    ? 'bg-emerald-600 text-white'
                    : layer3Pending
                      ? 'bg-amber-500 text-white'
                      : layer3Rejected
                        ? 'bg-rose-600 text-white'
                        : 'bg-indigo-600 text-white'
                }`}
              >
                {layer3Verified ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : layer3Pending ? (
                  <Clock className="h-4 w-4" />
                ) : (
                  '3'
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <IdCard className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>Lớp 3: Kiểm duyệt Thẻ sinh viên</span>
                </div>

                {layer3Verified && (
                  <p className="mt-1.5 inline-flex items-start gap-1 text-xs font-bold leading-relaxed text-emerald-700">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>Gia sư Sinh viên ĐH Huế – Đã xác thực toàn diện 3 lớp</span>
                  </p>
                )}

                {layer3Pending && (
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed text-amber-800">
                    Đang chờ Quản trị viên đối chiếu Thẻ sinh viên với MSSV và Email .edu.vn.
                  </p>
                )}

                {layer3Rejected && (
                  <p className="mt-1.5 text-xs font-semibold leading-relaxed text-rose-700">
                    Ảnh thẻ sinh viên chưa đạt kiểm duyệt. Vui lòng xem lý do và tải lại ảnh rõ nét.
                  </p>
                )}

                {verificationStatus === 'UNVERIFIED' && (
                  <div className="mt-1.5 space-y-1.5">
                    <p className="text-xs font-bold leading-relaxed text-indigo-900">
                      {layer1Verified
                        ? 'Đã xác thực Email .edu.vn (Lớp 1) • Chờ tải ảnh Thẻ sinh viên (Lớp 3)'
                        : 'Chờ tải ảnh Thẻ sinh viên (Lớp 3)'}
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      Hãy tải ảnh mặt trước Thẻ sinh viên ĐH Huế để Quản trị viên đối chiếu chuyên
                      ngành và thời hạn thẻ còn hiệu lực.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        studentCardSectionRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'center',
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      <span>Tải ảnh Thẻ sinh viên ngay</span>
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {verificationStatus === 'REJECTED' && rejectReason && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <strong>Hồ sơ bị từ chối kiểm duyệt:</strong> {rejectReason}. Vui lòng đối chiếu lại
            MSSV và tải ảnh thẻ sinh viên rõ nét.
          </div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Profile Form */}
        <form onSubmit={handleSaveProfile} className="card space-y-5 p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">1. Thông tin cá nhân &amp; Giảng dạy</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Họ và tên *
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Mã số sinh viên ĐH Huế (Chống trùng thẻ) *
              </label>
              <input
                type="text"
                value={form.student_code}
                onChange={(e) => setForm((f) => ({ ...f, student_code: e.target.value }))}
                placeholder="VD: 22S1020015"
                className="input-field font-mono uppercase"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email sinh viên (.edu.vn) *
              </label>
              <input
                type="email"
                value={form.student_email}
                onChange={(e) => setForm((f) => ({ ...f, student_email: e.target.value }))}
                placeholder="mssv@dhsphue.edu.vn"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Trường thành viên Đại học Huế
              </label>
              <select
                value={form.university}
                onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                className="input-field"
              >
                {HUE_UNIVERSITIES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Học phí / buổi (VNĐ)
              </label>
              <input
                type="number"
                step={5000}
                min={80000}
                value={form.hourly_rate}
                onChange={(e) => setForm((f) => ({ ...f, hourly_rate: Number(e.target.value) }))}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Chuyên ngành học
            </label>
            <input
              type="text"
              value={form.major}
              onChange={(e) => setForm((f) => ({ ...f, major: e.target.value }))}
              placeholder="Sư phạm Toán học, Sư phạm Tiếng Anh..."
              className="input-field"
            />
          </div>

          {/* 5 Standard Subject Groups */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Nhóm môn học nhận dạy (5 nhóm chuẩn)
            </label>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((subj) => {
                const active =
                  subj === OTHER_SUBJECTS_LABEL
                    ? hasOtherSubjects
                    : form.subjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubjectGroup(subj)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/40'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>

            {hasOtherSubjects && (
              <div className="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
                <p className="text-xs font-semibold text-indigo-900">
                  Môn cụ thể thuộc nhóm Các môn học khác (tùy chọn):
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {OTHER_SUBJECT_SUGGESTIONS.map((item) => {
                    const selected = specificOtherSubjects.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleSpecificOtherSubject(item)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                          selected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-400'
                        }`}
                      >
                        {selected ? `✓ ${item}` : `+ ${item}`}
                      </button>
                    );
                  })}
                  {specificOtherSubjects
                    .filter((s) => !OTHER_SUBJECT_SUGGESTIONS.includes(s))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => toggleSpecificOtherSubject(custom)}
                        className="rounded-lg border border-blue-600 bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        ✓ {custom} ×
                      </button>
                    ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customOtherSubject}
                    onChange={(e) => setCustomOtherSubject(e.target.value)}
                    placeholder="Nhập thêm môn khác (VD: Công nghệ, Âm nhạc...)"
                    className="input-field py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomOtherSubject}
                    className="btn-secondary shrink-0 py-2 text-xs"
                  >
                    Thêm
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Grade Levels */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Khối lớp THPT nhận dạy
            </label>
            <div className="flex flex-wrap gap-2">
              {GRADE_LEVELS.map((g) => {
                const active = form.grade_levels.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleMulti('grade_levels', g)}
                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wards */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Khu vực phường nhận dạy tại Thành phố Huế
            </label>
            <div className="flex flex-wrap gap-2">
              {HUE_WARDS.map((w) => {
                const active = form.wards.includes(w);
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => toggleMulti('wards', w)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    {w}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Giới thiệu bản thân &amp; Thành tích học tập
            </label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Điểm GPA, chứng chỉ IELTS/VSTEP, giải thưởng HSG, kinh nghiệm gia sư..."
              className="input-field"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full py-3">
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu hồ sơ...' : 'Lưu thông tin hồ sơ gia sư'}
          </button>
        </form>

        {/* Right: Public Avatar + Secure Student Card Upload */}
        <div className="space-y-6 lg:col-span-5">
          {/* Public Avatar Upload Card */}
          <div className="card space-y-4 p-6">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Camera className="h-5 w-5" />
              </div>
              <span>2. Ảnh đại diện công khai (Avatar)</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Ảnh chân dung thân thiện hiển thị công khai trên Trang chủ và Hồ sơ gia sư (tách biệt
              hoàn toàn với ảnh thẻ sinh viên bảo mật).
            </p>

            <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
              <TutorAvatar
                avatarUrl={avatarUrl}
                fullName={form.full_name}
                sizeClass="w-20 h-20"
                textSizeClass="text-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">
                  {form.full_name || 'Gia sư Sinh viên ĐH Huế'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {avatarUrl ? 'Đang sử dụng ảnh đại diện' : 'Đang hiển thị chữ cái viết tắt'}
                </p>
              </div>
            </div>

            <form onSubmit={handleUploadAvatar} className="space-y-3">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-3 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50">
                <Camera className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {selectedAvatarFile
                    ? selectedAvatarFile.name
                    : 'Chọn ảnh đại diện mới (JPG, PNG, WEBP ≤ 3MB)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={(e) => setSelectedAvatarFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                disabled={uploadingAvatar || !selectedAvatarFile}
                className="btn-primary w-full py-2.5 text-xs"
              >
                <Upload className="h-4 w-4" />
                {uploadingAvatar ? 'Đang tải ảnh đại diện...' : 'Lưu ảnh đại diện công khai'}
              </button>
            </form>
          </div>

          {/* Secure Student Card Upload */}
          <div ref={studentCardSectionRef} className="card space-y-5 p-6">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span>3. Tải ảnh Thẻ Sinh viên bảo mật</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Ảnh thẻ sinh viên Đại học Huế được lưu riêng tư trong thư mục bảo mật{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold">
                private_cards/
              </code>
              , tuyệt đối không công khai và chỉ Quản trị viên mới xem được để đối chiếu.
            </p>

            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {cardPreviewUrl ? (
                <>
                  <img
                    src={cardPreviewUrl}
                    alt="Thẻ sinh viên Đại học Huế"
                    className="h-56 w-full bg-white object-contain p-3"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-slate-900"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Phóng to
                  </button>
                </>
              ) : (
                <div className="flex h-48 flex-col items-center justify-center text-slate-400">
                  <FileImage className="h-10 w-10" />
                  <p className="mt-2 text-xs font-medium">Chưa có ảnh thẻ sinh viên</p>
                </div>
              )}
            </div>

            <form onSubmit={handleUploadCard} className="space-y-3">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-4 py-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/80">
                <Upload className="h-6 w-6 text-indigo-600" />
                <span className="mt-2 text-xs font-bold text-slate-800">
                  {selectedFile ? selectedFile.name : 'Chọn ảnh mặt trước thẻ sinh viên ĐH Huế'}
                </span>
                <span className="mt-1 text-[11px] text-slate-500">
                  Hỗ trợ JPG, PNG, WEBP, SVG (tối đa 5MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                disabled={uploading || !selectedFile}
                className="btn-primary w-full py-2.5"
              >
                <Upload className="h-4 w-4" />
                {uploading ? 'Đang tải lên bảo mật...' : 'Gửi ảnh thẻ sinh viên để xét duyệt'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Modal phóng to ảnh thẻ SV */}
      {zoomOpen && cardPreviewUrl && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Ảnh thẻ sinh viên đã tải lên</h3>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={cardPreviewUrl}
              alt="Thẻ sinh viên phóng to"
              className="w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

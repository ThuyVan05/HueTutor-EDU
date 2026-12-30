import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck,
  Save,
  CheckCircle2,
  AlertTriangle,
  Search,
  MapPin,
  Phone,
  GraduationCap,
  School,
  Target,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { HUE_WARDS, STUDENT_GRADES } from '../../constants/hueData';

export default function StudentProfilePage() {
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [justCompleted, setJustCompleted] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    student_grade: '',
    ward: '',
    address: '',
    school_name: '',
    learning_goal: '',
  });

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get('/students/me/profile');
        const p = res.data.data;
        setForm({
          full_name: p.user?.full_name || '',
          phone: p.user?.phone || '',
          student_grade: p.student_grade || '',
          ward: p.ward || '',
          address: p.address || '',
          school_name: p.school_name || '',
          learning_goal: p.learning_goal || '',
        });
        setIsComplete(Boolean(p.isProfileComplete));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Không thể tải hồ sơ học sinh.');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const missingFields = [];
  if (!form.full_name.trim() || form.full_name.trim().length < 2) missingFields.push('Họ và tên');
  if (!form.phone.trim() || form.phone.trim().length < 8) missingFields.push('Số điện thoại');
  if (!form.student_grade.trim()) missingFields.push('Cấp lớp');
  if (!form.ward.trim()) missingFields.push('Phường/xã tại Huế');
  if (!form.address.trim() || form.address.trim().length < 3) missingFields.push('Địa chỉ nhà cụ thể');

  const handleSave = async (e) => {
    e.preventDefault();
    if (missingFields.length > 0) {
      toast.error(`Vui lòng điền đầy đủ: ${missingFields.join(', ')}.`);
      return;
    }

    setSaving(true);
    try {
      const res = await axiosClient.put('/students/me/profile', {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        student_grade: form.student_grade,
        ward: form.ward,
        address: form.address.trim(),
        school_name: form.school_name.trim(),
        learning_goal: form.learning_goal.trim(),
      });
      const completedNow = Boolean(res.data?.data?.isProfileComplete);
      setIsComplete(completedNow);
      if (completedNow) setJustCompleted(true);
      await refreshUser();
      toast.success(
        res.data?.message || 'Cập nhật hồ sơ học sinh thành công!'
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu hồ sơ học sinh.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="card h-96 animate-pulse p-6" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Hồ sơ Học sinh / Phụ huynh
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Tài khoản dùng chung cho Học sinh THPT (Lớp 10, 11, 12) và Phụ huynh tại TP. Huế để
              tìm gia sư và theo dõi tiến độ từng buổi học.
            </p>
          </div>
        </div>

        {isComplete ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Hồ sơ đã hoàn thiện
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-700">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Chưa hoàn thiện hồ sơ
          </span>
        )}
      </div>

      {/* Status Banner */}
      {isComplete ? (
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-950">
                {justCompleted
                  ? 'Chúc mừng! Bạn đã hoàn tất thông tin hồ sơ học sinh'
                  : 'Hồ sơ học sinh của bạn đã đầy đủ thông tin'}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                Bạn đã có thể tìm kiếm gia sư phù hợp, đặt lịch học thử 1 buổi hoặc đăng yêu cầu tìm
                gia sư mới tại Thành phố Huế.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/" className="btn-primary text-xs">
              <Search className="h-4 w-4" />
              <span>Bắt đầu tìm gia sư ngay</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/student/requests" className="btn-secondary text-xs">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Đăng yêu cầu</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-amber-950">
              Vui lòng hoàn tất 5 thông tin bắt buộc trước khi tìm gia sư
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              Thông tin địa chỉ nhà cụ thể và số điện thoại được bảo mật — chỉ hiển thị cho Gia sư
              sau khi Gia sư đã xác nhận lịch dạy thử.
            </p>
            {missingFields.length > 0 && (
              <p className="mt-1.5 text-xs font-bold text-amber-800">
                Còn thiếu: {missingFields.join(' • ')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Profile Form */}
      <form onSubmit={handleSave} className="card mt-6 space-y-6 p-6 sm:p-8">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            1. Thông tin bắt buộc (Học sinh &amp; Địa điểm học tại Huế)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Dùng để gợi ý gia sư gần khu vực của bạn và liên hệ sắp xếp buổi học thử.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Họ và tên học sinh *
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                placeholder="VD: Nguyễn Hoàng Gia Bảo"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Phone className="h-3.5 w-3.5 text-indigo-600" />
                <span>Số điện thoại liên hệ (Phụ huynh / Học sinh) *</span>
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="VD: 0914222301"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
                <span>Khối lớp đang học (THPT) *</span>
              </label>
              <select
                value={form.student_grade}
                onChange={(e) => setForm((f) => ({ ...f, student_grade: e.target.value }))}
                className="input-field"
                required
              >
                <option value="">-- Chọn lớp đang học --</option>
                {STUDENT_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                <span>Phường / Xã tại TP. Huế *</span>
              </label>
              <select
                value={form.ward}
                onChange={(e) => setForm((f) => ({ ...f, ward: e.target.value }))}
                className="input-field"
                required
              >
                <option value="">-- Chọn phường tại TP. Huế --</option>
                {HUE_WARDS.map((w) => (
                  <option key={w} value={w}>
                    Phường {w}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Địa chỉ nhà cụ thể (Số nhà, tên đường tại Huế) *
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="VD: Số 42 đường Lê Lợi, Phường Thuận Hóa, TP. Huế"
                className="input-field"
                required
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6">
          <h2 className="text-base font-bold text-slate-900">
            2. Thông tin bổ sung (Tùy chọn)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Giúp Gia sư sinh viên ĐH Huế chuẩn bị giáo án và phương pháp giảng dạy phù hợp hơn.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <School className="h-3.5 w-3.5 text-blue-600" />
                <span>Tên trường phổ thông đang theo học</span>
              </label>
              <input
                type="text"
                value={form.school_name}
                onChange={(e) => setForm((f) => ({ ...f, school_name: e.target.value }))}
                placeholder="VD: THPT Hai Bà Trưng, THPT Chuyên Quốc Học, THPT Nguyễn Huệ..."
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Target className="h-3.5 w-3.5 text-indigo-600" />
                <span>Mục tiêu học tập chung</span>
              </label>
              <textarea
                rows={3}
                value={form.learning_goal}
                onChange={(e) => setForm((f) => ({ ...f, learning_goal: e.target.value }))}
                placeholder="VD: Nâng điểm trung bình môn Toán & Tiếng Anh lên 8.5+, ôn thi học kỳ hoặc kỳ thi Tốt nghiệp THPT Quốc gia..."
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-400">
            Các trường có dấu <strong className="text-rose-500">*</strong> là bắt buộc.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {isComplete && (
              <Link to="/" className="btn-secondary text-xs">
                <Search className="h-4 w-4" />
                <span>Bắt đầu tìm gia sư ngay</span>
              </Link>
            )}
            <button type="submit" disabled={saving} className="btn-primary px-6">
              <Save className="h-4 w-4" />
              <span>{saving ? 'Đang lưu hồ sơ...' : 'Lưu thông tin hồ sơ'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

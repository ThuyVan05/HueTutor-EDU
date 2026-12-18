import React, { useEffect, useState, useCallback } from 'react';
import { Search, Lock, Unlock, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import axiosClient from '../../api/axiosClient';
import StatusBadge from '../../components/StatusBadge';
import VerifiedBadge from '../../components/VerifiedBadge';
import { formatDateVN } from '../../constants/hueData';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/users', {
        params: { role: roleFilter, search },
      });
      setUsers(res.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể tải danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleActive = async (u) => {
    try {
      const res = await axiosClient.patch(`/admin/users/${u.id}/toggle-active`);
      toast.success(res.data.message);
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể thay đổi trạng thái tài khoản.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-2xl font-extrabold text-slate-900">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <span>Quản lý Tài khoản Người dùng</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi toàn bộ tài khoản Quản trị viên, Gia sư sinh viên ĐH Huế và Học sinh tại Huế.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, email, SĐT..."
              className="input-field py-2 pl-10 text-xs"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="input-field w-auto py-2 text-xs"
          >
            <option value="ALL">Tất cả vai trò</option>
            <option value="TUTOR">Gia sư SV ĐH Huế</option>
            <option value="STUDENT">Học sinh</option>
            <option value="ADMIN">Quản trị viên</option>
          </select>
        </div>
      </div>

      <div className="mt-6 card p-4 sm:p-6">
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-bold">Người dùng</th>
                <th className="px-5 py-3.5 font-bold">Vai trò</th>
                <th className="px-5 py-3.5 font-bold">Thông tin chi tiết</th>
                <th className="px-5 py-3.5 font-bold">Trạng thái</th>
                <th className="px-5 py-3.5 text-right font-bold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Đang tải danh sách người dùng...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Không tìm thấy người dùng phù hợp.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{u.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {u.email} • {u.phone || 'Chưa có SĐT'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Tham gia: {formatDateVN(u.created_at)}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={u.role} />
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {u.tutor_profile ? (
                        <div className="space-y-1.5">
                          <div className="text-slate-700">
                            <strong>{u.tutor_profile.university}</strong> (
                            {u.tutor_profile.student_code || 'Chưa có MSSV'})
                          </div>
                          <VerifiedBadge status={u.tutor_profile.verification_status} compact />
                        </div>
                      ) : u.student_profile ? (
                        <div className="text-slate-700">
                          Phường <strong>{u.student_profile.ward || 'TP. Huế'}</strong> •{' '}
                          {u.student_profile.student_grade || 'THCS/THPT'}
                        </div>
                      ) : (
                        <span className="text-slate-400">Quản trị hệ thống</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.is_active ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      {u.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                            u.is_active
                              ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {u.is_active ? (
                            <>
                              <Lock className="h-3.5 w-3.5" /> Khóa
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3.5 w-3.5" /> Mở khóa
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

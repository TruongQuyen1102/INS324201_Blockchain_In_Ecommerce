import React, { useMemo, useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useTech, type TechUserRecord } from '../../context/TechContext';

export const TechUsersPage: React.FC = () => {
  const { users, techUser, createUser, updateUser, toggleUserStatus, deleteUser } = useTech();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | 'Customer' | 'Sales' | 'Technician'>('All');

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<TechUserRecord | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'Customer' | 'Sales' | 'Technician'>('Customer');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const stats = useMemo(
    () => ({
      total: users.length,
      customers: users.filter((u) => u.role === 'Customer').length,
      sales: users.filter((u) => u.role === 'Sales').length,
      techs: users.filter((u) => u.role === 'Technician').length,
    }),
    [users]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchQ =
        !q ||
        String(u.user_id).includes(q) ||
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      const matchRole = roleFilter === 'All' || u.role === roleFilter;
      return matchQ && matchRole;
    });
  }, [users, query, roleFilter]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setRole('Customer');
    setPassword('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (u: TechUserRecord) => {
    setEditingUser(u);
    setFullName(u.full_name);
    setEmail(u.email);
    setPhone(u.phone_number || '');
    setRole(u.role);
    setPassword('');
    setIsActive(u.is_active);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = editingUser
      ? await updateUser(editingUser.user_id, {
          full_name: fullName,
          email,
          phone_number: phone,
          role,
          is_active: isActive,
          password: password.trim() || undefined,
        })
      : await createUser({
          full_name: fullName,
          email,
          phone_number: phone,
          password,
          role,
        });
    setSubmitting(false);
    if (ok) setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-[#002761] leading-tight">User Management</h1>
          <p className="text-sm text-[#48546E] mt-1">
            Manage Customer, Sales, and Technician accounts and enforce RBAC status.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] text-white text-sm font-semibold shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create User
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Total Accounts</span>
            <Users className="w-4 h-4 text-[#0056D2]" />
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Customers</span>
            <UserCheck className="w-4 h-4 text-[#1B8057]" />
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3">{stats.customers}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Sales Staff</span>
            <Shield className="w-4 h-4 text-[#0056D2]" />
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3">{stats.sales}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#DAE1ED] p-5 shadow-xs">
          <div className="flex items-start justify-between">
            <span className="text-xs font-semibold text-[#48546E]">Technicians</span>
            <Shield className="w-4 h-4 text-[#C86A00]" />
          </div>
          <p className="text-2xl font-bold text-[#002761] mt-3">{stats.techs}</p>
        </div>
      </div>

      {/* Filters & Centered Table */}
      <section className="bg-white rounded-2xl border border-[#DAE1ED] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#EEF2F7] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, name, or email..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
            />
          </div>

          <div className="flex items-center gap-2">
            {(['All', 'Customer', 'Sales', 'Technician'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                  roleFilter === r
                    ? 'bg-[#002761] text-white'
                    : 'bg-[#F3F6FB] text-[#48546E] hover:text-[#002761]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#EEF2F7] text-[11px] font-bold uppercase tracking-wider text-[#48546E]">
                <th className="py-3 px-4 text-center">ID</th>
                <th className="py-3 px-4 text-center">Full Name</th>
                <th className="py-3 px-4 text-center">Email</th>
                <th className="py-3 px-4 text-center">Phone</th>
                <th className="py-3 px-4 text-center">Role</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filtered.map((u) => {
                const isSelf = techUser?.user_id === u.user_id;
                return (
                  <tr key={u.user_id} className="hover:bg-[#F8FAFF]">
                    <td className="py-3.5 px-4 font-bold text-[#64748B] text-center">
                      #{u.user_id}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#002761] whitespace-nowrap text-center">
                      {u.full_name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#48546E] text-center">{u.email}</td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] whitespace-nowrap text-center">
                      {u.phone_number || '—'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          u.role === 'Technician'
                            ? 'bg-[#EEF2FF] text-[#3730A3]'
                            : u.role === 'Sales'
                            ? 'bg-[#E3EEFF] text-[#0056D2]'
                            : 'bg-[#F1F5F9] text-[#48546E]'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-center">
                      <div className="inline-flex items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => void toggleUserStatus(u.user_id, !u.is_active)}
                          className={`relative w-9 h-5 rounded-full transition-colors ${
                            isSelf ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                          } ${u.is_active ? 'bg-[#1B8057]' : 'bg-[#CBD5E1]'}`}
                        >
                          <span
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
                              u.is_active ? 'left-4.5' : 'left-0.5'
                            }`}
                          />
                        </button>
                        <span
                          className={`text-xs font-bold ${
                            u.is_active ? 'text-[#1B8057]' : 'text-[#D32F2F]'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-center">
                      <div className="inline-flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Edit User"
                          className="w-8 h-8 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#0056D2] hover:text-[#0056D2] text-[#48546E] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => void deleteUser(u.user_id)}
                            title="Delete User"
                            className="w-8 h-8 rounded-lg border border-[#DAE1ED] bg-white hover:border-[#D32F2F] hover:text-[#D32F2F] text-[#48546E] inline-flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#DAE1ED] max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EEF2F7] pb-3">
              <h3 className="text-lg font-bold text-[#002761]">
                {editingUser ? `Edit User #${editingUser.user_id}` : 'Create New User'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#002761] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#002761] mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#002761] mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'Customer' | 'Sales' | 'Technician')}
                    className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] bg-white text-sm focus:outline-none focus:border-[#0056D2]"
                  >
                    <option value="Customer">Customer</option>
                    <option value="Sales">Sales</option>
                    <option value="Technician">Technician</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#002761] mb-1">
                  {editingUser ? 'Reset Password ' : 'Password '}
                  {editingUser && (
                    <span className="font-normal text-[#64748B]">(optional — leave blank to keep current)</span>
                  )}
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  required={!editingUser}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editingUser ? 'Enter new temporary password (min 8 chars)' : 'Min 8 characters'}
                  className="w-full px-3 py-2 rounded-lg border border-[#DAE1ED] text-sm focus:outline-none focus:border-[#0056D2]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#DAE1ED] text-xs font-bold text-[#48546E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#0056D2] hover:bg-[#0048B0] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

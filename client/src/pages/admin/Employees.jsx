import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, User, Edit2, Filter } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from 'react-router-dom';

const Employees = () => {
    const { user } = useAuth();
    const location = useLocation();
    const [users, setUsers] = useState([]);
    const [branches, setBranches] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({ username: '', password: '', role: 'waiter', branch_id: '' });
    const [loading, setLoading] = useState(true);
    const [selectedBranchFilter, setSelectedBranchFilter] = useState('');

    const isAdmin = user?.role === 'admin';
    const isManagerView = location.pathname.startsWith('/manager');

    // Determine the effective branch ID to use
    // If Manager View + Admin -> Use selectedBranchId
    // If Manager View + Manager -> Use user.branch_id
    // If Admin View -> Use selectedBranchFilter (dropdown)
    const effectiveBranchId = isManagerView
        ? (isAdmin ? user?.selectedBranchId : user?.branch_id)
        : selectedBranchFilter;

    useEffect(() => {
        fetchUsers();
        if (isAdmin) {
            fetchBranches();
        }
    }, [effectiveBranchId, isManagerView]);

    const fetchBranches = async () => {
        try {
            const res = await axios.get('/api/branches');
            setBranches(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchUsers = async () => {
        setLoading(true);
        try {
            let url = '/api/users';
            // If in Manager View, force the branch ID
            if (isManagerView) {
                if (effectiveBranchId) url += `?branch_id=${effectiveBranchId}`;
            }
            // If in Admin View, use filter if set
            else if (isAdmin && selectedBranchFilter) {
                url += `?branch_id=${selectedBranchFilter}`;
            }

            const res = await axios.get(url);
            setUsers(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bu kullanıcıyı silmek istediğinize emin misiniz?')) return;
        try {
            await axios.delete(`/api/users/${id}`);
            fetchUsers();
        } catch (err) {
            alert('Silme işlemi başarısız');
        }
    };

    // ... (rest of helper functions)

    const handleEdit = (userToEdit) => {
        setEditingUser(userToEdit);
        setFormData({
            username: userToEdit.username,
            password: '',
            role: userToEdit.role,
            branch_id: userToEdit.branch_id || ''
        });
        setIsModalOpen(true);
    };

    const openNewUserModal = () => {
        setEditingUser(null);
        setFormData({
            username: '',
            password: '',
            role: 'waiter',
            branch_id: isManagerView ? effectiveBranchId : ''
        });
        setIsModalOpen(true);
    };

    // ... handleSubmit ...
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingUser) {
                const payload = { ...formData };
                if (!payload.password) delete payload.password;
                await axios.put(`/api/users/${editingUser.id}`, payload);
            } else {
                await axios.post('/api/users', formData);
            }

            setIsModalOpen(false);
            setEditingUser(null);
            setFormData({ username: '', password: '', role: 'waiter', branch_id: '' });
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || 'Hata oluştu');
        }
    };

    const allRoles = {
        admin: 'Yönetici',
        branch_manager: 'Şube Müdürü',
        waiter: 'Garson',
        kitchen: 'Mutfak',
        cashier: 'Kasa'
    };

    const availableRoles = Object.entries(allRoles).filter(([key]) => {
        if (isAdmin) return true;
        return !['admin', 'branch_manager'].includes(key);
    });

    const getBranchName = (id) => {
        const b = branches.find(branch => branch.id === id);
        return b ? b.name : '-';
    };

    // Find current branch name for display
    const currentBranchName = isManagerView && isAdmin && effectiveBranchId
        ? getBranchName(Number(effectiveBranchId))
        : null;

    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Çalışan Yönetimi {currentBranchName && ` - ${currentBranchName}`}</h2>
                    <p className="text-gray-500 text-sm dark:text-gray-400">
                        {isManagerView
                            ? 'Şube çalışanlarını yönetin.'
                            : 'Tüm şubelerdeki çalışanları yönetin.'}
                    </p>
                </div>

                <div className="flex gap-2">
                    {isAdmin && !isManagerView && (
                        <select
                            className="bg-white border text-gray-700 text-sm rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                            value={selectedBranchFilter}
                            onChange={(e) => setSelectedBranchFilter(e.target.value)}
                        >
                            <option value="">Tüm Şubeler</option>
                            {branches.map(b => (
                                <option key={b.id} value={b.id}>{b.name}</option>
                            ))}
                        </select>
                    )}
                    <button
                        onClick={openNewUserModal}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" /> Yeni Çalışan Ekle
                    </button>
                </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border dark:border-gray-700 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 dark:bg-gray-900 border-b dark:border-gray-700">
                        <tr>
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Kullanıcı Adı</th>
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Rol</th>
                            {isAdmin && <th className="px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">Şube</th>}
                            <th className="px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {users.map(u => (
                            <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="px-6 py-4 flex items-center gap-3">
                                    <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-full">
                                        <User className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                    </div>
                                    <span className="font-medium text-gray-900 dark:text-gray-200">{u.username}</span>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded-full">
                                        {allRoles[u.role] || u.role}
                                    </span>
                                </td>
                                {isAdmin && (
                                    <td className="px-6 py-4 text-gray-600 text-sm">
                                        {/* If we have full branch objects in users or just ID? 
                                            The backend query 'SELECT *' returns branch_id. 
                                            Ideally we need branch name or join. 
                                            For now, let's look up from branches state if loaded. */}
                                        {getBranchName(u.branch_id)}
                                    </td>
                                )}
                                <td className="px-6 py-4 flex gap-2">
                                    <button
                                        onClick={() => handleEdit(u)}
                                        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition"
                                        title="Düzenle"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(u.id)}
                                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                                        title="Sil"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {users.length === 0 && !loading && (
                    <div className="p-8 text-center text-gray-500">Kayıtlı kullanıcı yok.</div>
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 border dark:border-gray-700">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold dark:text-gray-100">{editingUser ? 'Çalışanı Düzenle' : 'Yeni Çalışan'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">✕</button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kullanıcı Adı</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={formData.username}
                                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>

                            {isAdmin && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Şube</label>
                                    <select
                                        className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                        value={formData.branch_id}
                                        onChange={e => setFormData({ ...formData, branch_id: e.target.value })}
                                        required
                                    >
                                        <option value="">Şube Seçiniz</option>
                                        {branches.map(b => (
                                            <option key={b.id} value={b.id}>{b.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Şifre {editingUser && '(Değişmeyecekse boş bırakın)'}</label>
                                <input
                                    type="password"
                                    required={!editingUser}
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Rol</label>
                                <select
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={formData.role}
                                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                                >
                                    {availableRoles.map(([key, label]) => (
                                        <option key={key} value={key}>{label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 px-4 py-2 border dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200"
                                >
                                    İptal
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                >
                                    {editingUser ? 'Güncelle' : 'Kaydet'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Employees;

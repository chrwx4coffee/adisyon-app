import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Plus, Building2, MapPin, User, Shield, Briefcase, Trash2, X, ChevronRight, Loader2, Pencil } from 'lucide-react';
import clsx from 'clsx';

const BranchSelection = () => {
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { selectBranch } = useAuth();
    const navigate = useNavigate();

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        managerId: '', // ID of selected existing user
        managerPassword: ''
    });

    const [editingBranchId, setEditingBranchId] = useState(null);

    const [users, setUsers] = useState([]); // List of potential managers
    const [formLoading, setFormLoading] = useState(false);

    useEffect(() => {
        fetchBranches();
        fetchUsers();
    }, []);

    const fetchBranches = async () => {
        try {
            const res = await axios.get('/api/branches');
            setBranches(res.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await axios.get('/api/users');
            setUsers(res.data);
        } catch (error) {
            console.error("Error fetching users:", error);
        }
    };

    const handleSelectBranch = (branchId) => {
        selectBranch(branchId);
        navigate('/admin/dashboard');
    };

    const handleEditBranch = (e, branch) => {
        e.stopPropagation();
        setEditingBranchId(branch.id);
        setFormData({
            name: branch.name,
            address: branch.address,
            managerId: '' // We might not know the current manager easily without extra info, keep blank or handled differently
        });
        setIsModalOpen(true);
    };

    const handleDeleteBranch = async (e, branchId) => {
        e.stopPropagation();
        if (window.confirm('Bu şubeyi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) {
            try {
                await axios.delete(`/api/branches/${branchId}`);
                fetchBranches();
            } catch (error) {
                console.error(error);
                alert('Şube silinirken hata oluştu');
            }
        }
    };

    const openCreateModal = () => {
        setEditingBranchId(null);
        setFormData({ name: '', address: '', managerId: '' });
        setIsModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);

        const payload = {
            name: formData.name,
            address: formData.address,
            managerId: formData.managerId
        };

        try {
            if (editingBranchId) {
                await axios.put(`/api/branches/${editingBranchId}`, payload);
            } else {
                await axios.post('/api/branches', payload);
            }
            setIsModalOpen(false);
            setFormData({ name: '', address: '', managerId: '' });
            setEditingBranchId(null);
            fetchBranches();
        } catch (error) {
            console.error(error);
            alert(`Şube ${editingBranchId ? 'güncellenirken' : 'eklenirken'} hata oluştu`);
        } finally {
            setFormLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-6xl mx-auto">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Şubeler</h1>
                        <p className="text-gray-500 mt-1">Yönetmek istediğiniz şubeyi seçin veya düzenleyin</p>
                    </div>
                    <button
                        onClick={openCreateModal}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl flex items-center gap-2 transition-all shadow-lg hover:shadow-blue-200"
                    >
                        <Plus className="w-5 h-5" />
                        Yeni Şube Ekle
                    </button>
                </header>

                {loading ? (
                    <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {branches.map(branch => (
                            <div
                                key={branch.id}
                                onClick={() => handleSelectBranch(branch.id)}
                                className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-xl transition-all cursor-pointer border border-gray-100 group relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 transform scale-y-0 group-hover:scale-y-100 transition-transform origin-top" />

                                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => handleEditBranch(e, branch)}
                                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                        title="Düzenle"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={(e) => handleDeleteBranch(e, branch.id)}
                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                        title="Sil"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                                        <Building2 className="w-6 h-6" />
                                    </div>
                                    {/* Removed ChevronRight as buttons are now top-right */}
                                </div>
                                <h3 className="text-xl font-bold text-gray-800 mb-2">{branch.name}</h3>
                                <div className="flex items-center text-gray-500 text-sm">
                                    <MapPin className="w-4 h-4 mr-1" />
                                    {branch.address}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
                        <div className="p-6 border-b flex justify-between items-center bg-gray-50 sticky top-0 z-10">
                            <h2 className="text-xl font-bold">{editingBranchId ? 'Şube Düzenle' : 'Yeni Şube Ekle'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="overflow-y-auto p-6 flex-1 space-y-8">
                            <form id="branchForm" onSubmit={handleSubmit} className="space-y-8">
                                {/* Basic Info */}
                                <section>
                                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-blue-600">
                                        <Building2 className="w-5 h-5" /> Şube Bilgileri
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Şube Adı</label>
                                            <input
                                                required
                                                type="text"
                                                className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                                value={formData.name}
                                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Adres</label>
                                            <input
                                                required
                                                type="text"
                                                className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                                value={formData.address}
                                                onChange={e => setFormData({ ...formData, address: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                </section>

                                {/* Boss Info */}
                                <section className="p-4 bg-orange-50 rounded-xl border border-orange-100">
                                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-orange-600">
                                        <Shield className="w-5 h-5" /> Şube Patronu (Yönetici) Seçimi
                                    </h3>
                                    <div className="grid grid-cols-1 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Mevcut Çalışanlardan Seç</label>
                                            <select
                                                className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-orange-500 outline-none transition-all bg-white"
                                                value={formData.managerId}
                                                onChange={e => setFormData({ ...formData, managerId: e.target.value })}
                                            >
                                                <option value="">Seçiniz...</option>
                                                {users.map(user => (
                                                    <option key={user.id} value={user.id}>
                                                        {user.username} (Şu anki rolü: {user.role || 'Rol yok'})
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="text-xs text-gray-500 mt-2">
                                                * Seçilen kişi bu şubenin yöneticisi (branch_manager) olarak atanacaktır.
                                            </p>
                                        </div>
                                    </div>
                                </section>
                            </form>
                        </div>

                        <div className="p-6 border-t bg-gray-50 flex justify-end gap-3 sticky bottom-0 z-10">
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="px-6 py-2 text-gray-700 bg-white border rounded-lg hover:bg-gray-50 font-medium transition-colors"
                            >
                                İptal
                            </button>
                            <button
                                type="submit"
                                form="branchForm"
                                disabled={formLoading}
                                className="px-6 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 font-medium shadow-lg hover:shadow-blue-200 transition-all flex items-center gap-2"
                            >
                                {formLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                Kaydet ve Oluştur
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BranchSelection;

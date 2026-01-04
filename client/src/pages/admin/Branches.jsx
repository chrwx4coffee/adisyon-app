import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, MapPin, Phone, Trash2, Settings, ArrowRight, User, Pencil, X, FileText, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Branches = () => {
    const [branches, setBranches] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newBranch, setNewBranch] = useState({ name: '', address: '', phone: '', manager_id: '' });
    const [editingBranchId, setEditingBranchId] = useState(null);
    const [managers, setManagers] = useState([]);
    const navigate = useNavigate();
    const { selectBranch, token } = useAuth(); // Assuming auth context provides token for API calls if needed, though axios interceptors might handle it.

    // Report State
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportConfig, setReportConfig] = useState({ branchId: null, startDate: '', endDate: '' });

    useEffect(() => {
        fetchBranches();
        fetchManagers();
    }, []);

    const fetchBranches = async () => {
        try {
            const res = await axios.get('/api/branches');
            setBranches(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchManagers = async () => {
        try {
            const res = await axios.get('/api/users');
            const potentialManagers = res.data.filter(u => u.role === 'branch_manager');
            setManagers(potentialManagers);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreateOrUpdateBranch = async (e) => {
        e.preventDefault();
        try {
            if (editingBranchId) {
                await axios.put(`/api/branches/${editingBranchId}`, {
                    name: newBranch.name,
                    address: newBranch.address,
                    phone: newBranch.phone,
                    managerId: newBranch.manager_id
                });
            } else {
                await axios.post('/api/branches', { ...newBranch, phone: newBranch.phone, managerId: newBranch.manager_id });
            }
            setIsModalOpen(false);
            setNewBranch({ name: '', address: '', phone: '', manager_id: '' });
            setEditingBranchId(null);
            fetchBranches();
        } catch (err) {
            alert(`Şube ${editingBranchId ? 'güncellenirken' : 'oluşturulurken'} hata oluştu`);
        }
    };

    const openEditModal = (e, branch) => {
        e.stopPropagation();
        setNewBranch({
            name: branch.name,
            address: branch.address || '',
            phone: branch.phone || '',
            manager_id: branch.manager_id || ''
        });
        setEditingBranchId(branch.id);
        setIsModalOpen(true);
    };

    const openCreateModal = () => {
        setNewBranch({ name: '', address: '', phone: '', manager_id: '' });
        setEditingBranchId(null);
        setIsModalOpen(true);
    };

    const handleDeleteBranch = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm('Bu şubeyi silmek istediğinize emin misiniz?')) return;
        try {
            await axios.delete(`/api/branches/${id}`);
            fetchBranches();
        } catch (err) {
            alert('Silme başarısız');
        }
    };

    const handleManageBranch = (branchId) => {
        selectBranch(branchId);
        navigate('/manager');
    };

    // Report Functions
    const handleDownloadReport = async (branchId, startDate = null, endDate = null) => {
        try {
            let url = `/api/reports/${branchId}`;
            if (startDate && endDate) {
                url += `?startDate=${startDate}&endDate=${endDate}`;
            }

            const response = await axios.get(url, {
                responseType: 'blob', // Important for PDF download
            });

            // Create blob link to download
            const blob = new Blob([response.data], { type: 'application/pdf' });
            const link = document.createElement('a');
            link.href = window.URL.createObjectURL(blob);

            // Try to get filename from headers or default
            // Note: Accessing content-disposition header might be tricky with CORS settings depending on backend exposure, 
            // fallback to a generated name.
            const dateStr = startDate ? `${startDate}_${endDate}` : new Date().toISOString().split('T')[0];
            link.download = `Sube_Rapor_${branchId}_${dateStr}.pdf`;

            link.click();
            window.URL.revokeObjectURL(link.href);

        } catch (error) {
            console.error('Report download failed', error);
            alert('Rapor indirilemedi. Lütfen tekrar deneyin.');
        }
    };

    const openReportModal = (e, branchId) => {
        e.stopPropagation();
        // Set default dates (e.g., beginning of current month to today)
        const end = new Date().toISOString().split('T')[0];
        const start = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
        setReportConfig({ branchId, startDate: start, endDate: end });
        setIsReportModalOpen(true);
    };

    const handleCustomReportSubmit = (e) => {
        e.preventDefault();
        handleDownloadReport(reportConfig.branchId, reportConfig.startDate, reportConfig.endDate);
        setIsReportModalOpen(false);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Şube Yönetimi</h2>
                    <p className="text-gray-500 dark:text-gray-400">Tüm şubeleri buradan yönetebilirsiniz.</p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                    <Plus className="w-4 h-4" /> Yeni Şube Ekle
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {branches.map(branch => (
                    <div
                        key={branch.id}
                        onClick={() => handleManageBranch(branch.id)}
                        className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 cursor-pointer hover:shadow-md transition-shadow group relative overflow-hidden"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className="bg-blue-50 dark:bg-blue-900/30 p-3 rounded-lg">
                                <MapPin className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={(e) => openEditModal(e, branch)}
                                    className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg transition"
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={(e) => handleDeleteBranch(e, branch.id)}
                                    className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg transition"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">{branch.name}</h3>

                        <div className="space-y-2 mb-6">
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm">
                                <MapPin className="w-4 h-4" />
                                <span className="truncate">{branch.address || 'Adres girilmemiş'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm">
                                <Phone className="w-4 h-4" />
                                {branch.phone || 'Telefon girilmemiş'}
                            </div>
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm">
                                <User className="w-4 h-4" />
                                {branch.manager_name ? <span className="font-semibold text-blue-600 dark:text-blue-400">{branch.manager_name}</span> : 'Yönetici atanmamış'}
                            </div>
                        </div>

                        {/* Report Buttons */}
                        <div className="grid grid-cols-2 gap-3 mt-4 border-t dark:border-gray-700 pt-4">
                            <button
                                onClick={(e) => { e.stopPropagation(); handleDownloadReport(branch.id); }}
                                className="flex items-center justify-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/50 transition-colors text-sm font-medium"
                                title="Bugünün Raporunu İndir"
                            >
                                <FileText className="w-4 h-4" />
                                Gün Sonu
                            </button>
                            <button
                                onClick={(e) => openReportModal(e, branch.id)}
                                className="flex items-center justify-center gap-2 px-3 py-2 bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-colors text-sm font-medium"
                                title="Tarih Aralığı Seç"
                            >
                                <Calendar className="w-4 h-4" />
                                Geçmiş
                            </button>
                        </div>

                    </div>
                ))}
            </div>

            {/* Create/Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6 border dark:border-gray-700">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold dark:text-gray-100">{editingBranchId ? 'Şube Düzenle' : 'Yeni Şube Ekle'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"><X /></button>
                        </div>
                        <form onSubmit={handleCreateOrUpdateBranch} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Şube Adı</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={newBranch.name}
                                    onChange={e => setNewBranch({ ...newBranch, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Adres</label>
                                <textarea
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={newBranch.address}
                                    onChange={e => setNewBranch({ ...newBranch, address: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Telefon</label>
                                <input
                                    type="text"
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={newBranch.phone}
                                    onChange={e => setNewBranch({ ...newBranch, phone: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Yönetici Seç</label>
                                <select
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={newBranch.manager_id}
                                    onChange={e => setNewBranch({ ...newBranch, manager_id: e.target.value })}
                                >
                                    <option value="">Seçiniz</option>
                                    {managers.map(mgr => (
                                        <option key={mgr.id} value={mgr.id}>{mgr.username} ({mgr.role})</option>
                                    ))}
                                </select>
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium mt-4"
                            >
                                {editingBranchId ? 'Güncelle' : 'Şube Oluştur'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Report Date Selection Modal */}
            {isReportModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-sm w-full p-6 border dark:border-gray-700">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold dark:text-gray-100">Rapor Tarih Aralığı</h3>
                            <button onClick={() => setIsReportModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"><X /></button>
                        </div>
                        <form onSubmit={handleCustomReportSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Başlangıç Tarihi</label>
                                <input
                                    type="date"
                                    required
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={reportConfig.startDate}
                                    onChange={e => setReportConfig({ ...reportConfig, startDate: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bitiş Tarihi</label>
                                <input
                                    type="date"
                                    required
                                    className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 dark:text-white"
                                    value={reportConfig.endDate}
                                    onChange={e => setReportConfig({ ...reportConfig, endDate: e.target.value })}
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 font-medium mt-4"
                            >
                                Raporu İndir
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Branches;

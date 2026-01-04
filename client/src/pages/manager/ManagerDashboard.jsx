import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { Users, ShoppingBag, UtensilsCrossed, TrendingUp, Calendar, X, FileText } from 'lucide-react';

const ManagerDashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState({
        activeTables: 0,
        dailySales: 0,
        onlineStaff: 0
    });

    // Report State
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportConfig, setReportConfig] = useState({ branchId: null, startDate: '', endDate: '' });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                let url = '/api/reports/dashboard-stats';
                if (user?.role === 'admin' && user?.selectedBranchId) {
                    url += `?branch_id=${user.selectedBranchId}`;
                }
                const res = await axios.get(url);
                setStats(res.data);
            } catch (err) {
                console.error(err);
            }
        };

        if (user) {
            fetchStats();
        }
    }, [user, user?.selectedBranchId]);

    const handleDownloadReport = async (branchId, startDate = null, endDate = null) => {
        try {
            if (!branchId) {
                alert('Şube bilgisi bulunamadı');
                return;
            }

            let url = `/api/reports/${branchId}`;
            if (startDate && endDate) {
                url += `?startDate=${startDate}&endDate=${endDate}`;
            }

            const response = await axios.get(url, {
                responseType: 'blob'
            });

            // Create download link
            const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = blobUrl;

            // Get filename from header or default
            const contentDisposition = response.headers['content-disposition'];
            let filename = 'Z-Raporu.pdf';
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename\*=UTF-8''(.+)/);
                if (filenameMatch) {
                    filename = decodeURIComponent(filenameMatch[1]);
                }
            } else if (startDate) {
                filename = `Rapor_${startDate}_${endDate}.pdf`;
            }

            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(blobUrl);
        } catch (error) {
            console.error('Rapor alınırken hata oluştu:', error);
            alert('Rapor alınamadı: ' + (error.response?.data?.message || error.message));
        }
    };

    const openReportModal = () => {
        const branchId = user?.selectedBranchId || user?.branch_id;
        // Set default dates (beginning of current month to today)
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
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200">Hoş Geldiniz, {user?.username}</h1>
                <p className="text-gray-500 mt-1 dark:text-gray-400">Şube performans özeti ve yönetimi.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4">
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl">
                        <TrendingUp className="w-8 h-8" />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Günlük Ciro</p>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-200">₺{stats.dailySales.toLocaleString()}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4">
                    <div className="p-4 bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-xl">
                        <UtensilsCrossed className="w-8 h-8" />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Aktif Masalar</p>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-200">{stats.activeTables}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4">
                    <div className="p-4 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-xl">
                        <Users className="w-8 h-8" />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Çalışan Personel</p>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-200">{stats.onlineStaff}</h3>
                    </div>
                </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl p-6">
                <h3 className="text-lg font-bold text-blue-800 dark:text-blue-300 mb-2">Hızlı İşlemler</h3>
                <div className="flex gap-4">
                    <button
                        onClick={() => handleDownloadReport(user?.selectedBranchId || user?.branch_id)}
                        className="bg-blue-600 dark:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors flex items-center gap-2"
                    >
                        <FileText className="w-4 h-4" />
                        Gün Sonu Raporu Al
                    </button>
                    <button
                        onClick={openReportModal}
                        className="bg-purple-600 dark:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 dark:hover:bg-purple-600 transition-colors flex items-center gap-2"
                    >
                        <Calendar className="w-4 h-4" />
                        Geçmiş Rapor
                    </button>
                    <button className="bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors">
                        Personel Duyurusu Ekle
                    </button>
                </div>
            </div>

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

export default ManagerDashboard;

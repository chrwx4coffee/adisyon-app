import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

const AdminDashboard = () => {
    const { logout } = useAuth();
    const [stats, setStats] = useState({
        total_revenue: 0,
        total_orders: 0,
        total_branches: 0,
        total_users: 0,
        active_tables: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await axios.get('/api/reports/global-stats');
                setStats(res.data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const statCards = [
        { label: 'Toplam Ciro', value: `₺${Number(stats.total_revenue).toLocaleString()}`, color: 'bg-green-500' },
        { label: 'Toplam Sipariş', value: stats.total_orders, color: 'bg-blue-500' },
        { label: 'Aktif Şube', value: stats.total_branches, color: 'bg-purple-500' },
        { label: 'Kayıtlı Çalışan', value: stats.total_users, color: 'bg-orange-500' },
        { label: 'Dolu Masalar', value: stats.active_tables, color: 'bg-red-500' },
    ];

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200">Yönetim Paneli</h1>
                    <p className="text-gray-500 dark:text-gray-400">Sistem genel durumu ve istatistikler.</p>
                </div>
                <button onClick={logout} className="bg-red-50 px-4 py-2 rounded-lg text-red-600 font-medium hover:bg-red-100 transition">
                    Çıkış Yap
                </button>
            </div>

            {loading ? (
                <div className="text-center py-10">Yükleniyor...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                    {statCards.map((card, idx) => (
                        <div key={idx} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2">{card.label}</h3>
                            <p className={`text-2xl font-bold ${card.color.replace('bg-', 'text-')}`}>{card.value}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
export default AdminDashboard;

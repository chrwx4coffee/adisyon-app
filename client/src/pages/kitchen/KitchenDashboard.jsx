import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { ChefHat, Clock, CheckCircle } from 'lucide-react';

const KitchenDashboard = () => {
    const { logout, user } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchOrders = async () => {
        try {
            const res = await axios.get('/api/orders/kitchen/all');
            setOrders(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    const handleReady = async (orderId, itemId) => {
        try {
            await axios.put(`/api/orders/${orderId}/items/${itemId}/ready`);
            // Optimistic update
            setOrders(prev => prev.map(order => ({
                ...order,
                items: order.items.filter(item => item.id !== itemId)
            })).filter(order => order.items.length > 0));
        } catch (err) {
            console.error(err);
            alert("İşlem başarısız");
        }
    };

    const getElapsedTime = (dateString) => {
        const diff = new Date() - new Date(dateString);
        const minutes = Math.floor(diff / 60000);
        return `${minutes} dk`;
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white p-6">
            <div className="flex justify-between items-center mb-8 border-b border-gray-700 pb-4">
                <div className="flex items-center gap-4">
                    <div className="bg-orange-600 p-3 rounded-xl">
                        <ChefHat className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Mutfak Paneli</h1>
                        <p className="text-gray-400 text-sm">Bekleyen Siparişler</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="font-bold">{user?.username || 'Mutfak'}</p>
                        <p className="text-xs text-gray-400">Personel</p>
                    </div>
                    <button
                        onClick={logout}
                        className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-sm font-medium transition"
                    >
                        Çıkış
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-20 text-gray-500">Yükleniyor...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {orders.length === 0 ? (
                        <div className="col-span-full text-center py-20">
                            <div className="bg-gray-800 inline-block p-8 rounded-full mb-4">
                                <CheckCircle className="w-16 h-16 text-green-500" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-300">Bekleyen Sipariş Yok</h2>
                            <p className="text-gray-500 mt-2">Tüm siparişler hazırlandı.</p>
                        </div>
                    ) : (
                        orders.map(order => (
                            <div key={order.id} className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 shadow-lg flex flex-col">
                                <div className="bg-gray-700 p-4 flex justify-between items-center">
                                    <h3 className="text-xl font-bold">Masa {order.table_no}</h3>
                                    <div className="flex items-center gap-1 text-orange-400 text-sm font-medium">
                                        <Clock className="w-4 h-4" />
                                        {getElapsedTime(order.created_at)}
                                    </div>
                                </div>
                                <div className="p-4 flex-1 space-y-3">
                                    {order.items.map(item => (
                                        <div key={item.id} className="flex justify-between items-center bg-gray-700/50 p-3 rounded-lg">
                                            <div>
                                                <span className="font-bold text-lg text-yellow-50">{item.quantity}x</span>
                                                <span className="ml-3 font-medium text-gray-200">{item.product_name}</span>
                                            </div>
                                            <button
                                                onClick={() => handleReady(order.id, item.id)}
                                                className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg transition"
                                            >
                                                <CheckCircle className="w-5 h-5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default KitchenDashboard;

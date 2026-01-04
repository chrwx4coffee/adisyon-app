import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Calendar, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PastOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const fetchOrders = async () => {
        try {
            const res = await axios.get('/api/orders?status=COMPLETED');
            setOrders(res.data);
        } catch (err) {
            console.error(err);
            alert("Geçmiş siparişler alınamadı");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const [selectedOrder, setSelectedOrder] = useState(null);
    const [orderDetails, setOrderDetails] = useState(null);
    const [returnQty, setReturnQty] = useState({}); // { itemId: qty }
    const { user } = useAuth(); // Need to check 'admin'/'branch_manager' role

    const fetchOrderDetails = async (orderId) => {
        try {
            const res = await axios.get(`/api/orders/${orderId}`);
            setOrderDetails(res.data);
            setSelectedOrder(res.data);
            setReturnQty({});
        } catch (err) {
            console.error(err);
            alert("Detaylar alınamadı");
        }
    };

    const handleReturnItem = async (itemId, currentQty) => {
        const qtyToReturn = parseInt(returnQty[itemId]) || 0;

        if (qtyToReturn <= 0) {
            alert("Lütfen geçerli bir iade adedi girin.");
            return;
        }
        if (qtyToReturn > currentQty) {
            alert("İade adedi mevcut adetten fazla olamaz.");
            return;
        }

        if (!window.confirm(`${qtyToReturn} adet ürün iade edilecek. Onaylıyor musunuz?`)) return;

        try {
            await axios.post(`/api/orders/${selectedOrder.id}/items/${itemId}/return`, {
                returnQuantity: qtyToReturn
            });
            alert("İade işlemi başarılı.");
            // Refresh
            fetchOrderDetails(selectedOrder.id);
            fetchOrders(); // Refresh list to update totals
        } catch (err) {
            console.error(err);
            alert("İade başarısız: " + (err.response?.data?.message || err.message));
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => navigate(-1)}
                        className="bg-white p-2 rounded-lg shadow-sm hover:bg-gray-50 transition"
                    >
                        <ArrowLeft className="w-6 h-6 text-gray-600" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <FileText className="w-8 h-8 text-blue-600" /> Geçmiş Siparişler
                    </h1>
                </div>

                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Sipariş ID</th>
                                <th className="p-4 font-semibold text-gray-600">Masa No</th>
                                <th className="p-4 font-semibold text-gray-600">Tarih</th>
                                <th className="p-4 font-semibold text-gray-600 text-right">Tutar</th>
                                {(user?.role === 'admin' || user?.role === 'branch_manager') && (
                                    <th className="p-4 font-semibold text-gray-600 w-32">İşlem</th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {orders.map(order => (
                                <tr key={order.id} className="hover:bg-gray-50 transition">
                                    <td className="p-4 text-gray-800">#{order.id}</td>
                                    <td className="p-4 font-bold text-gray-800">{order.table_no}</td>
                                    <td className="p-4 text-gray-600 text-sm">
                                        {new Date(order.created_at).toLocaleString('tr-TR')}
                                    </td>
                                    <td className="p-4 font-bold text-green-600 text-right">
                                        {Number(order.total_amount).toFixed(2)} TL
                                    </td>
                                    {(user?.role === 'admin' || user?.role === 'branch_manager') && (
                                        <td className="p-4 text-right">
                                            <button
                                                onClick={() => fetchOrderDetails(order.id)}
                                                className="bg-red-50 text-red-600 px-3 py-1 rounded-lg text-sm font-medium hover:bg-red-100 transition"
                                            >
                                                İade / Detay
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {orders.length === 0 && !loading && (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-400">
                                        Henüz tamamlanmış sipariş bulunmuyor.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Modal */}
            {selectedOrder && orderDetails && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                        <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">Sipariş Detayı #{selectedOrder.id}</h2>
                                <p className="text-sm text-gray-500">Masa: {selectedOrder.table_no}</p>
                            </div>
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-200 rounded-full transition"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1">
                            <h3 className="font-bold text-gray-700 mb-4">Ürün Listesi</h3>
                            <div className="space-y-3">
                                {orderDetails.items.map(item => (
                                    <div key={item.id} className={`flex items-center justify-between p-3 rounded-lg border ${item.status === 'RETURNED' ? 'bg-red-50 border-red-100' : 'bg-white border-gray-100 shadow-sm'}`}>
                                        <div>
                                            <p className={`font-medium ${item.status === 'RETURNED' ? 'text-gray-500 line-through' : 'text-gray-800'}`}>
                                                {item.product_name || `Ürün #${item.product_id}`}
                                            </p>
                                            <div className="flex gap-4 text-sm text-gray-500 mt-1">
                                                <span>{item.quantity} Adet</span>
                                                <span>x {item.price} TL</span>
                                            </div>
                                            {item.status === 'RETURNED' && (
                                                <span className="text-xs text-red-500 font-bold mt-1 inline-block">İADE EDİLDİ</span>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <span className={`font-bold ${item.status === 'RETURNED' ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                                                {(item.quantity * item.price).toFixed(2)} TL
                                            </span>

                                            {item.status === 'ACTIVE' && (
                                                <div className="flex items-center gap-2 pl-4 border-l">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max={item.quantity}
                                                        placeholder="Adet"
                                                        value={returnQty[item.id] || ''}
                                                        onChange={(e) => setReturnQty(prev => ({ ...prev, [item.id]: e.target.value }))}
                                                        className="w-16 p-1 border rounded text-sm text-center outline-none focus:ring-2 focus:ring-red-200"
                                                    />
                                                    <button
                                                        onClick={() => handleReturnItem(item.id, item.quantity)}
                                                        className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded hover:bg-red-200 transition font-medium"
                                                    >
                                                        İade Et
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 bg-gray-50 border-t">
                            <div className="flex justify-between items-center text-lg font-bold">
                                <span>Toplam Tutar:</span>
                                <span>{Number(orderDetails.total_amount).toFixed(2)} TL</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PastOrders;

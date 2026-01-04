import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowLeft, RotateCcw, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ReturnedItems = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        fetchReturns();
    }, []);

    const fetchReturns = async () => {
        try {
            const res = await axios.get('/api/reports/returned-items');
            setItems(res.data);
        } catch (err) {
            console.error(err);
            alert("İade geçmişi alınamadı");
        } finally {
            setLoading(false);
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
                        <RotateCcw className="w-8 h-8 text-red-600" /> İade Geçmişi
                    </h1>
                </div>

                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-red-50 border-b border-red-100">
                            <tr>
                                <th className="p-4 font-semibold text-red-800">Ürün</th>
                                <th className="p-4 font-semibold text-red-800">Masa</th>
                                <th className="p-4 font-semibold text-red-800">Miktar</th>
                                <th className="p-4 font-semibold text-red-800">İade Eden</th>
                                <th className="p-4 font-semibold text-red-800">Zaman</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {items.map(item => (
                                <tr key={item.id} className="hover:bg-gray-50 transition">
                                    <td className="p-4 font-medium text-gray-800">{item.product_name}</td>
                                    <td className="p-4 text-gray-800 font-bold">{item.table_no}</td>
                                    <td className="p-4 text-gray-800">
                                        {item.quantity} x {item.price} TL
                                    </td>
                                    <td className="p-4 text-gray-600 flex items-center gap-2">
                                        <User className="w-4 h-4" /> {item.returned_by_user || 'Bilinmiyor'}
                                    </td>
                                    <td className="p-4 text-gray-500 text-sm">
                                        {new Date(item.returned_at).toLocaleString('tr-TR')}
                                    </td>
                                </tr>
                            ))}
                            {items.length === 0 && !loading && (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-400">
                                        İade edilmiş ürün bulunmuyor.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ReturnedItems;

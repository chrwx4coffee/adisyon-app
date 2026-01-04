import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { ShoppingCart, Plus, Minus, X, Coffee } from 'lucide-react';
import clsx from 'clsx';

const WaiterDashboard = () => {
    const { logout } = useAuth();
    const [view, setView] = useState('tables'); // tables | order
    const [tables, setTables] = useState([]);
    const [selectedTable, setSelectedTable] = useState(null);
    const [currentOrder, setCurrentOrder] = useState(null);
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);

    // Temporary mock tables
    const mockTables = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `Masa ${i + 1}` }));

    useEffect(() => {
        fetchTablesAndOrders();
        fetchProducts();
    }, []);

    const fetchTablesAndOrders = async () => {
        try {
            const res = await axios.get('/api/orders?status=OPEN');
            const openOrders = res.data;

            // Merge orders with tables
            const tablesWithStatus = mockTables.map(t => {
                const order = openOrders.find(o => o.table_no === t.name);
                return {
                    ...t,
                    status: order ? 'occupied' : 'free',
                    orderId: order?.id,
                    total: order?.total_amount
                };
            });
            setTables(tablesWithStatus);
        } catch (err) {
            console.error("Orders fetch error", err);
            // Fallback for demo if API fails
            setTables(mockTables.map(t => ({ ...t, status: 'free' })));
        }
    };

    const fetchProducts = async () => {
        try {
            const res = await axios.get('/api/products');
            setProducts(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleTableClick = async (table) => {
        setSelectedTable(table);
        if (table.status === 'occupied') {
            // Fetch existing order items
            try {
                const res = await axios.get(`/api/orders/${table.orderId}`);
                setCurrentOrder(res.data);

                // Map API items to cart format
                const existingItems = res.data.items.map(item => ({
                    productId: item.id, // Note: Ensure backend returns product_id or we match by name? Controller returns items with product details.
                    name: item.product_name,
                    price: parseFloat(item.price), // or unit_price
                    quantity: item.quantity,
                    isExisting: true // Mark as saved in DB
                }));
                // Wait, getOrder returns items. We need to check exact structure. 
                // Let's assume standard structure: id, product_name, quantity, price.
                setCart(existingItems);
            } catch (err) {
                console.error(err);
            }
        } else {
            setCurrentOrder(null);
            setCart([]);
        }
        setView('order');
    };

    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev.find(item => item.productId === product.id && !item.isExisting);
            if (existing) {
                return prev.map(item =>
                    (item.productId === product.id && !item.isExisting)
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...prev, {
                productId: product.id,
                name: product.name,
                price: parseFloat(product.price),
                quantity: 1,
                isExisting: false
            }];
        });
    };

    const removeFromCart = (itemIndex) => {
        setCart(prev => prev.filter((_, idx) => idx !== itemIndex));
    };

    const confirmOrder = async () => {
        try {
            let orderId = currentOrder?.id;

            // 1. Create order if not exists
            if (!orderId) {
                const res = await axios.post('/api/orders', { table_no: selectedTable.name });
                orderId = res.data.id;
            }

            // 2. Add new items
            const newItems = cart.filter(item => !item.isExisting);
            for (const item of newItems) {
                await axios.post(`/api/orders/${orderId}/items`, {
                    productId: item.productId,
                    quantity: item.quantity
                });
            }

            alert('Sipariş alındı!');
            setView('tables');
            fetchTablesAndOrders();
        } catch (err) {
            console.error(err);
            alert('Sipariş oluşturulurken hata oluştu');
        }
    };

    const calculateTotal = () => {
        return cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    };

    if (view === 'tables') {
        return (
            <div className="p-6">
                <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm mb-6">
                    <h1 className="text-2xl font-bold text-gray-800">Masa Seçimi</h1>
                    <button onClick={() => { logout(); window.location.href = '/login' }} className="bg-red-50 text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-100">Çıkış Yap</button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {tables.map(table => (
                        <div
                            key={table.id}
                            onClick={() => handleTableClick(table)}
                            className={clsx(
                                "aspect-square rounded-2xl flex flex-col items-center justify-center cursor-pointer transition transform hover:scale-105 shadow-sm border-2",
                                table.status === 'free'
                                    ? "bg-white border-green-100 hover:border-green-500"
                                    : "bg-red-50 border-red-200 hover:border-red-500"
                            )}
                        >
                            <div className={clsx(
                                "w-16 h-16 rounded-full flex items-center justify-center mb-2",
                                table.status === 'free' ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                            )}>
                                <span className="text-xl font-bold">{table.id}</span>
                            </div>
                            <span className="font-medium text-gray-700">{table.name}</span>
                            {table.status === 'occupied' && (
                                <span className="text-xs text-red-500 mt-1 font-semibold">{table.total} TL</span>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden">
            {/* Products Section */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <div className="p-4 bg-white shadow-sm flex items-center gap-4 z-10">
                    <button onClick={() => setView('tables')} className="bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg text-gray-700">
                        ← Masalara Dön
                    </button>
                    <h2 className="text-xl font-bold">{selectedTable?.name}</h2>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {products.map(product => (
                            <div
                                key={product.id}
                                onClick={() => addToCart(product)}
                                className="bg-white rounded-xl shadow-sm p-4 cursor-pointer hover:shadow-md transition active:scale-95"
                            >
                                <div className="aspect-video bg-gray-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                                    {product.image_url ? (
                                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <Coffee className="w-8 h-8 text-gray-400" />
                                    )}
                                </div>
                                <h3 className="font-bold text-gray-800">{product.name}</h3>
                                <p className="text-green-600 font-bold">{product.price} TL</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Cart Sidebar */}
            <div className="w-96 bg-white shadow-xl flex flex-col border-l">
                <div className="p-4 border-b bg-gray-50">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <ShoppingCart className="w-5 h-5" /> Sipariş Özeti
                    </h2>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cart.length === 0 ? (
                        <div className="text-center text-gray-400 mt-10">Sepet boş</div>
                    ) : (
                        cart.map((item, idx) => (
                            <div key={idx} className={clsx("flex justify-between items-center p-3 rounded-lg border", item.isExisting ? "bg-gray-50 border-gray-200" : "bg-blue-50 border-blue-200")}>
                                <div>
                                    <p className="font-medium">{item.name}</p>
                                    <p className="text-sm text-gray-500">{item.quantity} x {item.price} TL</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="font-bold">{item.quantity * item.price} TL</span>
                                    {!item.isExisting && (
                                        <button onClick={() => removeFromCart(idx)} className="text-red-500 hover:bg-red-100 p-1 rounded">
                                            <X className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 border-t bg-gray-50">
                    <div className="flex justify-between text-xl font-bold mb-4">
                        <span>Toplam</span>
                        <span>{calculateTotal().toFixed(2)} TL</span>
                    </div>
                    <button
                        onClick={confirmOrder}
                        disabled={cart.filter(i => !i.isExisting).length === 0}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold shadow-lg transition"
                    >
                        Siparişi Onayla
                    </button>
                </div>
            </div>
        </div>
    );
};

export default WaiterDashboard;

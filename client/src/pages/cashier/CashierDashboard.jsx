import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { ShoppingCart, LogOut, Wallet, X, Coffee, ArrowLeft, CreditCard, Banknote, FileText, RotateCcw } from 'lucide-react';
import clsx from 'clsx';

const CashierDashboard = () => {
    const { logout, user } = useAuth();
    const navigate = useNavigate();
    const [view, setView] = useState('tables'); // 'tables' | 'order'

    // Data States
    const [floors, setFloors] = useState([]);
    const [selectedFloorId, setSelectedFloorId] = useState(null);
    const [tables, setTables] = useState([]); // Currently displayed tables (filtered by floor)

    const [selectedTable, setSelectedTable] = useState(null);
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [currentOrder, setCurrentOrder] = useState(null);
    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter states
    const [selectedCategory, setSelectedCategory] = useState('ALL');

    // Payment Modal State
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('CASH'); // 'CASH' | 'CARD'
    const [cashGiven, setCashGiven] = useState('');

    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        if (selectedFloorId && floors.length > 0) {
            updateDisplayedTables();
        }
    }, [selectedFloorId, floors]);

    const fetchInitialData = async () => {
        try {
            const [productsRes, categoriesRes] = await Promise.all([
                axios.get('/api/products'),
                axios.get('/api/categories')
            ]);
            setProducts(productsRes.data);
            setCategories(categoriesRes.data);
            await fetchFloorsAndTables();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchFloorsAndTables = async () => {
        try {
            // 1. Get Floors (includes tables and floor restrictions)
            const floorsRes = await axios.get('/api/floors');
            const floorsData = floorsRes.data;
            console.log("Floors Data Received:", floorsData);
            setFloors(floorsData);

            // 2. Get Open Orders to map status
            const ordersRes = await axios.get('/api/orders?status=OPEN');
            const openOrders = ordersRes.data;

            // Process floors to attach order status to tables inside them
            const processedFloors = floorsData.map(floor => ({
                ...floor,
                tables: floor.tables.map(t => {
                    const order = openOrders.find(o => o.table_no === t.table_no);
                    return {
                        ...t,
                        status: order ? 'occupied' : 'free',
                        orderId: order?.id,
                        total: order?.total_amount,
                        floor_restricted_ids: floor.restricted_product_ids || [] // Pass floor rules to table for easier access
                    };
                })
            }));

            setFloors(processedFloors);

            // Set initial floor
            if (!selectedFloorId && processedFloors.length > 0) {
                setSelectedFloorId(processedFloors[0].id);
            } else if (selectedFloorId) {
                // Refresh current view
                updateDisplayedTables(processedFloors); // Pass new data
            }

        } catch (err) {
            console.error("Error fetching tables", err);
        }
    };

    const updateDisplayedTables = (currentFloors = floors) => {
        const floor = currentFloors.find(f => f.id === selectedFloorId);
        if (floor) {
            setTables(floor.tables);
        } else {
            setTables([]);
        }
    };

    const handleTableClick = async (table) => {
        try {
            // Fetch detailed table info for restrictions (Table specific overrides)
            const tableDetailRes = await axios.get(`/api/tables/${table.id}`);
            const tableDetails = tableDetailRes.data;

            // Merge details: table metadata + order status + floor restrictions (already in table object from fetchFloors) + table specific restrictions
            setSelectedTable({
                ...table,
                ...tableDetails, // adds restricted_product_ids (table level), allowed_product_ids
                floor_restricted_ids: table.floor_restricted_ids // Ensure this is preserved
            });

            if (table.status === 'occupied') {
                await fetchOrderDetails(table.orderId);
            } else {
                setCurrentOrder(null);
                setCart([]);
            }

            setView('order');
        } catch (err) {
            console.error("Error selecting table", err);
            alert("Masa detayları alınamadı");
        }
    };

    const fetchOrderDetails = async (orderId) => {
        try {
            const res = await axios.get(`/api/orders/${orderId}`);
            setCurrentOrder(res.data);

            const items = res.data.items.map(item => ({
                id: item.id,
                productId: item.product_id,
                name: item.product_name,
                price: parseFloat(item.price),
                quantity: item.quantity,
                status: item.status, // ACTIVE or RETURNED
                isExisting: true
            }));

            const itemsWithNames = items.map(item => {
                const prod = products.find(p => p.id === item.productId);
                return { ...item, name: prod ? prod.name : item.name };
            });

            setCart(itemsWithNames);
        } catch (err) {
            console.error(err);
        }
    };

    const getFilteredProducts = () => {
        if (!selectedTable) return products; // Show all products if no table selected (for debugging)

        let filtered = products;

        // 0. Restriction Filtering
        // Combine restricted lists (Floor + Table)
        const floorRestricted = selectedTable.floor_restricted_ids || [];
        const tableRestricted = selectedTable.restricted_product_ids || [];
        const tableAllowed = selectedTable.allowed_product_ids || [];

        // Effective restricted set: (Floor U Table) - Allowed
        const restrictedSet = new Set([...floorRestricted, ...tableRestricted]);

        filtered = filtered.filter(p => {
            // If product is in restriction set, check if it's explicitly allowed
            if (restrictedSet.has(p.id)) {
                return tableAllowed.includes(p.id);
            }
            return true;
        });

        // 1. Category Filter
        if (selectedCategory !== 'ALL') {
            filtered = filtered.filter(p => p.category_id === parseInt(selectedCategory));
        }

        return filtered;

    };


    const addToCart = (product) => {
        // Always add as new pending item, or merge with other PENDING items for same product
        setCart(prev => {
            const existingPendingIdx = prev.findIndex(item => item.productId === product.id && !item.isExisting);

            if (existingPendingIdx > -1) {
                const newCart = [...prev];
                // CRITICAL FIX: Clone the item before modifying to avoid mutation in Strict Mode
                newCart[existingPendingIdx] = {
                    ...newCart[existingPendingIdx],
                    quantity: newCart[existingPendingIdx].quantity + 1
                };
                return newCart;
            }

            // New additions stay separate until saved
            return [...prev, {
                productId: product.id,
                name: product.name,
                price: parseFloat(product.price),
                quantity: 1,
                isExisting: false
            }];
        });
    };

    const handleQuantityChange = (index, delta) => {
        setCart(prev => {
            const newCart = [...prev];
            const item = { ...newCart[index] };

            // Prevent modifying RETURNED items
            if (item.status === 'RETURNED') return prev;

            const newQty = item.quantity + delta;

            if (newQty <= 0) {
                // If it's a new item, just remove it
                if (!item.isExisting) {
                    return prev.filter((_, i) => i !== index);
                }
                // If existing, prevent going below 1 via this handler (use X button)
                return prev;
            }

            item.quantity = newQty;

            // Mark as modified if it's existing
            if (item.isExisting) {
                item.isModified = true;
            }

            newCart[index] = item;
            return newCart;
        });
    };

    const handleRemoveItem = async (index) => {
        const item = cart[index];

        // Block actions on already returned items
        if (item.status === 'RETURNED') return;

        if (!item.isExisting) {
            // Just remove from local state
            setCart(prev => prev.filter((_, i) => i !== index));
            return;
        }

        // If existing, we need to call API
        if (!window.confirm(`${item.name} iade edilecek/iptal. Emin misiniz?`)) return;

        try {
            await axios.delete(`/api/orders/${currentOrder.id}/items/${item.id}`);
            // Refresh
            fetchOrderDetails(currentOrder.id);
            fetchFloorsAndTables();
        } catch (err) {
            console.error(err);
            if (err.response && err.response.status === 403) {
                alert("YETKİ HATASI: Ürün iadesi için YÖNETİCİ onayı gereklidir.");
            } else {
                alert("İptal işlemi başarısız");
            }
        }
    };

    const calculateTotal = () => {
        return cart
            .filter(item => item.status !== 'RETURNED')
            .reduce((acc, item) => acc + (item.price * item.quantity), 0);
    };

    // --- Payment Logic ---

    const openPaymentModal = () => {
        if (!currentOrder) {
            alert("Ödenecek aktif sipariş yok. Lütfen önce siparişi kaydedin.");
            return;
        }
        setPaymentMethod('CASH');
        setCashGiven('');
        setIsPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
    };

    const handleConfirmPayment = async () => {
        const total = calculateTotal();

        if (paymentMethod === 'CASH') {
            const given = parseFloat(cashGiven);
            if (isNaN(given) || given < total) {
                alert("Verilen tutar toplam tutardan az olamaz.");
                return;
            }
        }

        try {
            await axios.post(`/api/orders/${currentOrder.id}/close`, {
                method: paymentMethod,
                amount: total
            });

            alert("Ödeme başarıyla alındı.");
            closePaymentModal();
            setView('tables');
            fetchFloorsAndTables(); // Refresh tables
        } catch (err) {
            console.error(err);
            alert("Ödeme işlemi başarısız");
        }
    };

    const calculateChange = () => {
        const total = calculateTotal();
        const given = parseFloat(cashGiven);
        if (isNaN(given)) return 0;
        return Math.max(0, given - total);
    };

    const saveOrder = async () => {
        try {
            let orderId = currentOrder?.id;

            if (!orderId) {
                const res = await axios.post('/api/orders', { table_no: selectedTable.table_no });
                orderId = res.data.id;
                setCurrentOrder(res.data);
            }

            // 1. Handle New Items
            const newItems = cart.filter(item => !item.isExisting);
            for (const item of newItems) {
                await axios.post(`/api/orders/${orderId}/items`, {
                    productId: item.productId,
                    quantity: item.quantity
                });
            }

            // 2. Handle Modified Existing Items (PUT)
            const modifiedItems = cart.filter(item => item.isExisting && item.isModified);
            for (const item of modifiedItems) {
                await axios.put(`/api/orders/${orderId}/items/${item.id}`, {
                    quantity: item.quantity
                });
            }

            await fetchOrderDetails(orderId);
            alert('Sipariş kaydedildi');
            fetchFloorsAndTables(); // Refresh logic to update table total on dashboard behind
        } catch (err) {
            console.error(err);
            alert('Kaydetme başarısız');
        }
    };


    if (view === 'tables') {
        return (
            <div className="flex h-screen bg-gray-100 flex-col">
                <div className="bg-white px-6 py-4 shadow-sm flex justify-between items-center z-10">
                    <div>
                        <p className="text-sm text-gray-500">Hoşgeldin, {user?.username}</p>
                        {(user?.role === 'branch_manager' || user?.role === 'admin') && (
                            <button
                                onClick={() => navigate('/manager')}
                                className="mt-1 text-xs text-orange-600 font-bold hover:underline flex items-center gap-1"
                            >
                                <ArrowLeft className="w-3 h-3" /> Yönetim Paneline Dön
                            </button>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate('/cashier/history')}
                            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 border border-gray-200 flex items-center gap-2"
                        >
                            <FileText className="w-4 h-4" /> Geçmiş
                        </button>
                        <button
                            onClick={() => navigate('/cashier/returns')}
                            className="bg-red-50 text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-100 border border-red-100 flex items-center gap-2"
                        >
                            <RotateCcw className="w-4 h-4" /> İadeler
                        </button>
                        <button
                            onClick={() => { logout(); navigate('/login'); }}
                            className="bg-red-50 text-red-600 px-4 py-2 rounded-lg font-medium hover:bg-red-100 flex items-center gap-2 ml-2"
                        >
                            <LogOut className="w-4 h-4" /> Çıkış
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-hidden flex flex-col">
                    {/* Floor Tabs */}
                    <div className="bg-white border-b px-6 py-2 flex gap-2 overflow-x-auto">
                        {floors.map(floor => (
                            <button
                                key={floor.id}
                                onClick={() => setSelectedFloorId(floor.id)}
                                className={clsx(
                                    "px-4 py-2 rounded-lg font-medium transition whitespace-nowrap",
                                    selectedFloorId === floor.id
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                )}
                            >
                                {floor.name}
                            </button>
                        ))}
                    </div>

                    {/* Tables Grid */}
                    <div className="flex-1 overflow-y-auto p-6">
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                            {tables.map(table => (
                                <button
                                    key={table.id}
                                    onClick={() => handleTableClick(table)}
                                    className={clsx(
                                        "aspect-square rounded-2xl shadow-sm border-2 p-4 flex flex-col justify-center items-center gap-3 transition transform hover:scale-105 active:scale-95",
                                        table.status === 'occupied'
                                            ? "bg-red-50 border-red-200"
                                            : "bg-white border-gray-100 hover:border-blue-300"
                                    )}
                                >
                                    <div className={clsx(
                                        "w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg",
                                        table.status === 'occupied' ? "bg-red-100 text-red-600" : "bg-blue-50 text-blue-600"
                                    )}>
                                        {table.table_no.replace(/\D/g, '')}
                                    </div>
                                    <div className="text-center">
                                        <p className="font-bold text-gray-800 text-lg">{table.table_no}</p>
                                        <p className={clsx("text-xs font-medium", table.status === 'occupied' ? "text-red-500" : "text-green-500")}>
                                            {table.status === 'occupied'
                                                ? `${table.total || 0} TL`
                                                : "Boş"
                                            }
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden relative">
            {/* Products Area */}
            <div className="flex-1 flex flex-col overflow-hidden opacity-100 transition-opacity">
                <div className="bg-white p-4 shadow-sm z-10 flex items-center gap-4">
                    <button onClick={() => setView('tables')} className="bg-gray-100 hover:bg-gray-200 p-2 rounded-lg text-gray-700">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-xl font-bold text-gray-800">{selectedTable?.table_no}</h2>

                    <div className="flex-1 flex gap-2 overflow-x-auto pb-1 px-4">
                        <button
                            onClick={() => setSelectedCategory('ALL')}
                            className={clsx(
                                "px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition",
                                selectedCategory === 'ALL' ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            )}
                        >
                            Tümü
                        </button>
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setSelectedCategory(cat.id)}
                                className={clsx(
                                    "px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition",
                                    parseInt(selectedCategory) === cat.id ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                )}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {getFilteredProducts().map(product => (
                            <div
                                key={product.id}
                                onClick={() => addToCart(product)}
                                className="bg-white rounded-xl shadow-sm p-4 cursor-pointer hover:shadow-md transition active:scale-95 flex flex-col h-full"
                            >
                                <div className="aspect-video bg-gray-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                                    {product.image_url ? (
                                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <Coffee className="w-8 h-8 text-gray-400" />
                                    )}
                                </div>
                                <h3 className="font-bold text-gray-800 flex-1">{product.name}</h3>
                                <p className="text-green-600 font-bold mt-2">{product.price} TL</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Cart Sidebar */}
            <div className="w-96 bg-white shadow-xl flex flex-col border-l z-20">
                <div className="p-4 border-b bg-gray-50">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <ShoppingCart className="w-5 h-5" /> Sipariş Detayı
                    </h2>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cart.length === 0 ? (
                        <div className="text-center text-gray-400 mt-10">
                            Sepet boş <br />
                            <span className="text-xs">Ürün eklemek için menüye tıklayın</span>
                        </div>
                    ) : (
                        cart.map((item, idx) => (
                            <div key={idx} className={clsx(
                                "flex justify-between items-center p-3 rounded-lg border",
                                item.status === 'RETURNED' ? "bg-red-50 border-red-200" :
                                    item.isExisting ? "bg-gray-50 border-gray-200" : "bg-blue-50 border-blue-200"
                            )}>
                                <div>
                                    <p className={clsx("font-medium", item.status === 'RETURNED' && "line-through text-gray-400")}>
                                        {item.name}
                                        {item.status === 'RETURNED' && <span className="ml-2 text-xs text-red-500 font-bold no-underline decoration-0">(İADE)</span>}
                                    </p>
                                    <div className="flex items-center gap-2 mt-1">
                                        {item.status !== 'RETURNED' ? (
                                            <>
                                                <button
                                                    onClick={() => handleQuantityChange(idx, -1)}
                                                    className="w-6 h-6 bg-gray-200 rounded flex items-center justify-center hover:bg-gray-300"
                                                >
                                                    -
                                                </button>
                                                <span className="text-sm font-bold w-4 text-center">{item.quantity}</span>
                                                <button
                                                    onClick={() => handleQuantityChange(idx, 1)}
                                                    className="w-6 h-6 bg-gray-200 rounded flex items-center justify-center hover:bg-gray-300"
                                                >
                                                    +
                                                </button>
                                            </>
                                        ) : (
                                            <span className="text-sm text-gray-500">{item.quantity} Adet</span>
                                        )}
                                        <span className="text-xs text-gray-500 ml-1">x {item.price} TL</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className={clsx("font-bold", item.status === 'RETURNED' && "text-gray-400 line-through")}>
                                        {(item.quantity * item.price).toFixed(2)} TL
                                    </span>
                                    {item.status !== 'RETURNED' && (
                                        <button
                                            onClick={() => handleRemoveItem(idx)}
                                            className="text-red-500 hover:bg-red-100 p-1 rounded transition"
                                            title="İptal / İade"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 border-t bg-gray-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
                    <div className="flex justify-between text-xl font-bold mb-4">
                        <span>Toplam</span>
                        <span>{calculateTotal().toFixed(2)} TL</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={saveOrder}
                            disabled={cart.filter(i => !i.isExisting).length === 0 && cart.filter(i => i.isExisting && i.isModified).length === 0}
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold transition"
                        >
                            Siparişi Kaydet
                        </button>

                        <button
                            onClick={openPaymentModal}
                            disabled={!currentOrder}
                            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold transition flex items-center justify-center gap-2"
                        >
                            <Wallet className="w-5 h-5" /> Ödeme Al
                        </button>
                    </div>
                </div>
            </div>

            {/* Payment Modal */}
            {
                isPaymentModalOpen && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                            <div className="p-6 border-b flex justify-between items-center bg-gray-50">
                                <h2 className="text-xl font-bold flex items-center gap-2">
                                    <Wallet className="w-6 h-6 text-green-600" /> Ödeme Al
                                </h2>
                                <button onClick={closePaymentModal} className="text-gray-400 hover:text-gray-600 p-1">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="p-6 space-y-6">
                                <div className="flex justify-center mb-6">
                                    <div className="text-center">
                                        <p className="text-gray-500 font-medium mb-1">Toplam Tutar</p>
                                        <p className="text-4xl font-bold text-gray-800">{calculateTotal().toFixed(2)} TL</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() => setPaymentMethod('CASH')}
                                        className={clsx(
                                            "p-4 rounded-xl border-2 flex flex-col items-center gap-3 transition",
                                            paymentMethod === 'CASH'
                                                ? "border-green-500 bg-green-50 text-green-700"
                                                : "border-gray-200 hover:border-gray-300 text-gray-600"
                                        )}
                                    >
                                        <Banknote className="w-8 h-8" />
                                        <span className="font-bold">Nakit</span>
                                    </button>
                                    <button
                                        onClick={() => setPaymentMethod('CARD')}
                                        className={clsx(
                                            "p-4 rounded-xl border-2 flex flex-col items-center gap-3 transition",
                                            paymentMethod === 'CARD'
                                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                                : "border-gray-200 hover:border-gray-300 text-gray-600"
                                        )}
                                    >
                                        <CreditCard className="w-8 h-8" />
                                        <span className="font-bold">Kredi Kartı</span>
                                    </button>
                                </div>

                                {paymentMethod === 'CASH' && (
                                    <div className="bg-gray-50 p-4 rounded-xl space-y-4 border">
                                        <div>
                                            <label className="block text-sm font-bold text-gray-700 mb-2">Verilen Tutar (TL)</label>
                                            <input
                                                type="number"
                                                value={cashGiven}
                                                onChange={e => setCashGiven(e.target.value)}
                                                placeholder="0.00"
                                                className="w-full text-lg p-3 border rounded-lg outline-none focus:ring-2 focus:ring-green-200 focus:border-green-500 transition"
                                                autoFocus
                                            />
                                        </div>
                                        <div className="flex justify-between items-center pt-2 border-t">
                                            <span className="font-bold text-gray-600">Para Üstü:</span>
                                            <span className={clsx("text-xl font-bold", calculateChange() > 0 ? "text-green-600" : "text-gray-400")}>
                                                {calculateChange().toFixed(2)} TL
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="p-6 border-t bg-gray-50">
                                <button
                                    onClick={handleConfirmPayment}
                                    className="w-full bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition transform active:scale-[0.98]"
                                >
                                    Ödemeyi Tamamla
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );

};
export default CashierDashboard;

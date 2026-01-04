import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, LayoutGrid, CheckSquare, Square, Armchair, X } from 'lucide-react';

const TableManagement = () => {
    const [floors, setFloors] = useState([]);
    const [selectedFloorId, setSelectedFloorId] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modal States
    const [isFloorModalOpen, setIsFloorModalOpen] = useState(false);
    const [editingFloor, setEditingFloor] = useState(null);

    const [isTableModalOpen, setIsTableModalOpen] = useState(false);
    const [editingTable, setEditingTable] = useState(null);

    // Form Data
    const [floorForm, setFloorForm] = useState({ name: '', table_count: 0, restricted_product_ids: [] });
    const [tableForm, setTableForm] = useState({ chair_count: 4, restricted_product_ids: [] });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            const [floorsRes, productsRes] = await Promise.all([
                axios.get('/api/floors'),
                axios.get('/api/products')
            ]);
            setFloors(floorsRes.data);
            setProducts(productsRes.data);

            if (floorsRes.data.length > 0 && !selectedFloorId) {
                setSelectedFloorId(floorsRes.data[0].id);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchFloors = async () => {
        try {
            const res = await axios.get('/api/floors');
            setFloors(res.data);
            if (!res.data.find(f => f.id === selectedFloorId) && res.data.length > 0) {
                setSelectedFloorId(res.data[0].id);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // --- Floor Logic ---
    const handleAddFloor = () => {
        setEditingFloor(null);
        setFloorForm({ name: '', table_count: 5, restricted_product_ids: [] });
        setIsFloorModalOpen(true);
    };

    const handleEditFloor = (floor) => {
        setEditingFloor(floor);
        setFloorForm({
            name: floor.name,
            table_count: 0, // Not used for edit
            restricted_product_ids: floor.restricted_product_ids || []
        });
        setIsFloorModalOpen(true);
    };

    const handleDeleteFloor = async (id) => {
        if (!window.confirm('Bu katı ve içindeki tüm masaları silmek istediğinize emin misiniz?')) return;
        try {
            await axios.delete(`/api/floors/${id}`);
            fetchFloors();
        } catch (err) {
            alert('Kat silinemedi');
        }
    };

    const submitFloor = async (e) => {
        e.preventDefault();
        try {
            if (editingFloor) {
                await axios.put(`/api/floors/${editingFloor.id}`, {
                    name: floorForm.name,
                    restricted_product_ids: floorForm.restricted_product_ids
                });
            } else {
                await axios.post('/api/floors', floorForm);
            }
            setIsFloorModalOpen(false);
            fetchFloors();
        } catch (err) {
            alert('İşlem başarısız');
        }
    };

    // --- Table Logic ---
    const handleEditTable = (table) => {
        setEditingTable(table);
        fetchTableDetails(table.id);
    };

    const fetchTableDetails = async (id) => {
        try {
            const res = await axios.get(`/api/tables/${id}`);
            const table = res.data;
            setEditingTable(table);
            setTableForm({
                table_no: table.table_no, // Added table name
                chair_count: table.chair_count,
                restricted_product_ids: table.restricted_product_ids || [],
                allowed_product_ids: table.allowed_product_ids || []
            });
            setIsTableModalOpen(true);
        } catch (err) {
            console.error(err);
            alert('Masa bilgileri alınamadı');
        }
    };

    const submitTable = async (e) => {
        e.preventDefault();
        try {
            await axios.put(`/api/tables/${editingTable.id}`, tableForm);
            setIsTableModalOpen(false);
            fetchFloors(); // Refresh to update view (e.g. chair counts might display)
        } catch (err) {
            alert('Masa güncellenemedi');
        }
    };


    // Helper for restriction multi-select
    const toggleProductRestriction = (pid, isTable) => {
        if (!isTable) {
            // Logic for FLOOR (Simple 2-state: Allowed vs Blocked)
            const current = floorForm.restricted_product_ids;
            const newRestrictions = current.includes(pid)
                ? current.filter(id => id !== pid)
                : [...current, pid];
            setFloorForm({ ...floorForm, restricted_product_ids: newRestrictions });
        } else {
            // Logic for TABLE (3-state potential depending on floor)
            // 1. Is it blocked on the floor?
            const selectedFloor = floors.find(f => f.id === selectedFloorId);
            const isBlockedOnFloor = selectedFloor?.restricted_product_ids?.includes(pid);

            const currentRestricted = tableForm.restricted_product_ids || [];
            const currentAllowed = tableForm.allowed_product_ids || [];

            if (isBlockedOnFloor) {
                // If blocked on floor, default is BLOCKED. 
                // Creating an exception means adding to allowed_product_ids (UNBLOCK).
                // Toggle between: Blocked (Default) <-> Allowed (Exception)

                if (currentAllowed.includes(pid)) {
                    // It was allowed, remove allowing -> Back to blocked (default)
                    setTableForm({
                        ...tableForm,
                        allowed_product_ids: currentAllowed.filter(id => id !== pid)
                    });
                } else {
                    // It was blocked (default), make it allowed
                    setTableForm({
                        ...tableForm,
                        allowed_product_ids: [...currentAllowed, pid]
                    });
                }

            } else {
                // If NOT blocked on floor, default is ALLOWED.
                // Creating restriction means adding to restricted_product_ids (BLOCK).
                // Toggle between: Allowed (Default) <-> Blocked

                if (currentRestricted.includes(pid)) {
                    // It was blocked, remove block -> Back to allowed (default)
                    setTableForm({
                        ...tableForm,
                        restricted_product_ids: currentRestricted.filter(id => id !== pid)
                    });
                } else {
                    // It was allowed (default), make it blocked
                    setTableForm({
                        ...tableForm,
                        restricted_product_ids: [...currentRestricted, pid]
                    });
                }
            }
        }
    };

    const selectedFloor = floors.find(f => f.id === selectedFloorId);

    const getProductState = (pid) => {
        // Returns: 'BLOCKED_FLOOR', 'BLOCKED_TABLE', 'ALLOWED_OVERRIDE', 'ALLOWED_DEFAULT'
        const floor = floors.find(f => f.id === selectedFloorId);
        const isBlockedOnFloor = floor?.restricted_product_ids?.includes(pid);
        const isBlockedOnTable = tableForm.restricted_product_ids?.includes(pid);
        const isAllowedOnTable = tableForm.allowed_product_ids?.includes(pid);

        if (isBlockedOnFloor) {
            if (isAllowedOnTable) return 'ALLOWED_OVERRIDE';
            return 'BLOCKED_FLOOR';
        } else {
            if (isBlockedOnTable) return 'BLOCKED_TABLE';
            return 'ALLOWED_DEFAULT';
        }
    };

    if (loading) return <div>Yükleniyor...</div>;

    return (
        <div>
            {/* Header and Tabs Omitted for Brevity - Keeping same */}
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Masa Düzenle</h2>
                <div className="flex gap-2">
                    {floors.length > 0 && selectedFloor && (
                        <>
                            <button onClick={() => handleDeleteFloor(selectedFloorId)} className="bg-red-100 hover:bg-red-200 text-red-600 px-4 py-2 rounded-lg flex items-center gap-2">
                                <Trash2 className="w-4 h-4" /> Kat Sil
                            </button>
                            <button onClick={() => handleEditFloor(selectedFloor)} className="bg-blue-100 hover:bg-blue-200 text-blue-600 px-4 py-2 rounded-lg flex items-center gap-2">
                                <Edit2 className="w-4 h-4" /> Kat Düzenle
                            </button>
                        </>
                    )}
                    <button onClick={handleAddFloor} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        <Plus className="w-4 h-4" /> Kat Ekle
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2 border-b">
                {floors.map(floor => (
                    <button
                        key={floor.id}
                        onClick={() => setSelectedFloorId(floor.id)}
                        className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${selectedFloorId === floor.id
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border'
                            }`}
                    >
                        {floor.name}
                    </button>
                ))}
            </div>

            {/* Table Grid */}
            {selectedFloor ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {selectedFloor.tables && selectedFloor.tables.map(table => (
                        <div
                            key={table.id}
                            onClick={() => handleEditTable(table)}
                            className="bg-white p-4 rounded-xl border hover:shadow-md cursor-pointer transition flex flex-col items-center justify-center gap-2 h-32 relative group"
                        >
                            <div className="font-bold text-lg text-gray-800">{table.table_no}</div>
                            <div className="flex items-center gap-1 text-sm text-gray-500">
                                <Armchair className="w-4 h-4" />
                                <span>{table.chair_count}</span>
                            </div>
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition">
                                <Edit2 className="w-4 h-4 text-blue-500" />
                            </div>
                        </div>
                    ))}
                    {(!selectedFloor.tables || selectedFloor.tables.length === 0) && (
                        <div className="col-span-full text-center text-gray-500 py-10">
                            Bu katta masa yok.
                        </div>
                    )}
                </div>
            ) : (
                <div className="text-center text-gray-500 py-10">
                    Henüz hiç kat yok. Kat ekleyerek başlayın.
                </div>
            )}

            {/* Floor Modal - Keeping essentially same but updating restricted logic for display if needed */}
            {isFloorModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold">{editingFloor ? 'Kat Düzenle' : 'Kat Ekle'}</h3>
                            <button onClick={() => setIsFloorModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                        </div>
                        <form onSubmit={submitFloor} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Kat Adı</label>
                                <input type="text" required value={floorForm.name} onChange={e => setFloorForm({ ...floorForm, name: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                            {!editingFloor && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Masa Sayısı</label>
                                    <input type="number" min="0" value={floorForm.table_count} onChange={e => setFloorForm({ ...floorForm, table_count: parseInt(e.target.value) })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Yasaklı Ürünler (Bu kattaki tüm masalarda gizlenir)</label>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 border rounded-lg p-3 max-h-60 overflow-y-auto">
                                    {products.map(p => (
                                        <div
                                            key={p.id}
                                            onClick={() => toggleProductRestriction(p.id, false)}
                                            className={`flex items-center gap-2 p-2 rounded cursor-pointer border transition ${floorForm.restricted_product_ids.includes(p.id) ? 'bg-red-50 border-red-200' : 'hover:bg-gray-50'}`}
                                        >
                                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${floorForm.restricted_product_ids.includes(p.id) ? 'bg-red-500 border-red-500' : 'border-gray-300'}`}>
                                                {floorForm.restricted_product_ids.includes(p.id) && <CheckSquare className="w-3 h-3 text-white" />}
                                            </div>
                                            <span className={`text-sm ${floorForm.restricted_product_ids.includes(p.id) ? 'text-red-700 font-medium' : 'text-gray-700'}`}>{p.name}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button type="button" onClick={() => setIsFloorModalOpen(false)} className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50">İptal</button>
                                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editingFloor ? 'Güncelle' : 'Ekle'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Table Modal */}
            {isTableModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm z-50">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold">{editingTable?.table_no} Düzenle</h3>
                            <button onClick={() => setIsTableModalOpen(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                        </div>
                        <form onSubmit={submitTable} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Masa Adı / No</label>
                                <input type="text" required value={tableForm.table_no} onChange={e => setTableForm({ ...tableForm, table_no: e.target.value })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Sandalye Sayısı</label>
                                <input type="number" min="1" required value={tableForm.chair_count} onChange={e => setTableForm({ ...tableForm, chair_count: parseInt(e.target.value) })} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Ürün Kısıtlamaları</label>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 border rounded-lg p-3 max-h-60 overflow-y-auto">
                                    {products.map(p => {
                                        const state = getProductState(p.id);
                                        let styleClass = 'hover:bg-gray-50 border-gray-200';
                                        let icon = <Square className="w-4 h-4 text-gray-300" />;

                                        if (state === 'BLOCKED_TABLE') {
                                            styleClass = 'bg-red-50 border-red-200 text-red-700';
                                            icon = <CheckSquare className="w-4 h-4 text-red-500" />;
                                        } else if (state === 'BLOCKED_FLOOR') {
                                            styleClass = 'bg-gray-100 border-gray-300 text-gray-500 opacity-75';
                                            icon = <X className="w-4 h-4 text-gray-500" />;
                                        } else if (state === 'ALLOWED_OVERRIDE') {
                                            styleClass = 'bg-green-50 border-green-200 text-green-700';
                                            icon = <CheckSquare className="w-4 h-4 text-green-500" />;
                                        }

                                        return (
                                            <div
                                                key={p.id}
                                                onClick={() => toggleProductRestriction(p.id, true)}
                                                className={`flex items-center gap-2 p-2 rounded cursor-pointer border transition ${styleClass}`}
                                            >
                                                <div className="flex-shrink-0">
                                                    {icon}
                                                </div>
                                                <span className="text-sm font-medium truncate" title={p.name}>
                                                    {p.name}
                                                    {state === 'BLOCKED_FLOOR' && <span className="text-xs block font-normal">(Katta Yasaklı)</span>}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                                <p className="text-xs text-gray-500 mt-2">
                                    * Katta yasaklı ürünlere tıklayarak sadece bu masa için yasağı kaldırabilirsiniz (Yeşil).
                                    <br />
                                    * Normal ürünlere tıklayarak bu masa için yasaklayabilirsiniz (Kırmızı).
                                </p>
                            </div>

                            <div className="flex gap-3 mt-6">
                                <button type="button" onClick={() => setIsTableModalOpen(false)} className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50">İptal</button>
                                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Güncelle</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
};

export default TableManagement;

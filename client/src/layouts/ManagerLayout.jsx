import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, ShoppingBag, LogOut, UtensilsCrossed, ArrowLeft, List, FileText, RotateCcw, Moon, Sun } from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';
import clsx from 'clsx';

const ManagerLayout = () => {
    const { logout, user } = useAuth();
    const { logoUrl, theme, toggleLocalTheme } = useAppSettings();
    const location = useLocation();

    const menuItems = [
        { path: '/manager', icon: LayoutDashboard, label: 'Panel' },
        // POS removed from manager dashboard
        { path: '/manager/categories', icon: List, label: 'Kategoriler' },
        { path: '/manager/products', icon: ShoppingBag, label: 'Ürünler' },
        { path: '/manager/tables', icon: LayoutDashboard, label: 'Masalar' },
        { path: '/manager/employees', icon: Users, label: 'Çalışanlar' },
        { path: '/manager/history', icon: FileText, label: 'Geçmiş İşlemler' },
        { path: '/manager/returns', icon: RotateCcw, label: 'İade Geçmişi' },
    ];

    const handleLogout = () => {
        logout();
        window.location.href = '/login';
    };

    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-900 transition-colors">
            {/* Sidebar */}
            <aside className="w-64 bg-white dark:bg-gray-800 shadow-md flex flex-col transition-colors">
                <div className="p-6 border-b dark:border-gray-700 flex items-center gap-3">
                    <div className="bg-orange-600 p-2 rounded-lg">
                        {logoUrl ? (
                            <img
                                src={`http://localhost:3001${logoUrl}`}
                                alt="Logo"
                                className="w-6 h-6 object-contain filter brightness-0 invert"
                            />
                        ) : (
                            <UtensilsCrossed className="w-6 h-6 text-white" />
                        )}
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-gray-800 dark:text-gray-200">Adisyon</h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Şube Müdürü</p>
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-2">
                    {user?.role === 'admin' && (
                        <Link
                            to="/admin/branches"
                            className="flex items-center gap-3 px-4 py-3 mb-4 rounded-lg text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors font-medium border border-blue-100 dark:border-blue-800"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            Şube Seçimine Dön
                        </Link>
                    )}
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={clsx(
                                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                                    isActive
                                        ? "bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 font-medium"
                                        : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-200"
                                )}
                            >
                                <Icon className="w-5 h-5" />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <div className="flex items-center gap-3 mb-4 px-2">
                        <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 font-bold">
                            {user?.role?.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-200">{user?.role}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Müdür</p>
                        </div>
                    </div>

                    <button
                        onClick={toggleLocalTheme}
                        className="w-full flex items-center gap-2 justify-center px-4 py-2 mb-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors border border-gray-200 dark:border-gray-600"
                    >
                        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        {theme === 'dark' ? 'Aydınlık Mod' : 'Karanlık Mod'}
                    </button>

                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 justify-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                        <LogOut className="w-4 h-4" /> Çıkış Yap
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto p-8 dark:bg-gray-900 dark:text-gray-100">
                <Outlet />
            </main>
        </div>
    );
};

export default ManagerLayout;

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Unauthorized from './pages/Unauthorized';
import AdminDashboard from './pages/admin/AdminDashboard';
import WaiterDashboard from './pages/waiter/WaiterDashboard';
import KitchenDashboard from './pages/kitchen/KitchenDashboard';
import PastOrders from './pages/cashier/PastOrders';
import ReturnedItems from './pages/cashier/ReturnedItems';

import CashierDashboard from './pages/cashier/CashierDashboard';
import ManagerDashboard from './pages/manager/ManagerDashboard';
import { ProtectedRoute } from './components/ProtectedRoute';
import AdminLayout from './layouts/AdminLayout';
import ManagerLayout from './layouts/ManagerLayout';
import Products from './pages/admin/Products';
import Employees from './pages/admin/Employees';
import TableManagement from './pages/admin/TableManagement';
import Branches from './pages/admin/Branches';
import Categories from './pages/admin/Categories';
import AdminSettings from './pages/admin/AdminSettings';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/unauthorized" element={<Unauthorized />} />

                {/* Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<Navigate to="/admin/dashboard" replace />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="products" element={<Products />} />
                        <Route path="tables" element={<TableManagement />} />
                        <Route path="employees" element={<Employees />} />
                        <Route path="branches" element={<Branches />} />
                        <Route path="settings" element={<AdminSettings />} />
                    </Route>
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['waiter']} />}>
                    <Route path="/waiter" element={<WaiterDashboard />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['kitchen']} />}>
                    <Route path="/kitchen" element={<KitchenDashboard />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['cashier', 'admin']} />}>
                    <Route path="/cashier" element={<CashierDashboard />} />
                    <Route path="/cashier/history" element={<PastOrders />} />
                    <Route path="/cashier/returns" element={<ReturnedItems />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['branch_manager', 'admin']} />}>
                    <Route path="/manager" element={<ManagerLayout />}>
                        <Route index element={<ManagerDashboard />} />
                        <Route path="categories" element={<Categories />} />
                        <Route path="products" element={<Products />} />
                        <Route path="tables" element={<TableManagement />} />
                        <Route path="employees" element={<Employees />} />
                        {/* Re-using cashier components for manager history view */}
                        <Route path="history" element={<PastOrders />} />
                        <Route path="returns" element={<ReturnedItems />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </BrowserRouter>
    )
}

export default App

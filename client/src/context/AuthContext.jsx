import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const savedRole = localStorage.getItem('role');
        const savedBranch = localStorage.getItem('branch_id');

        if (token) {
            // Usually we verify token with backend, but for now trust standard storage or expiry handles it.
            // Ideally add /api/me endpoint.
            setUser({
                token,
                role: savedRole,
                branch_id: savedBranch
            });
            // Set default axios Auth header
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        }
        setLoading(false);
    }, []);

    const login = async (username, password) => {
        try {
            const res = await axios.post('/api/login', { username, password });
            const { token, role, branch_id } = res.data;

            localStorage.setItem('token', token);
            localStorage.setItem('role', role);
            localStorage.setItem('branch_id', branch_id);

            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            setUser({ token, role, branch_id });
            return { success: true, role };
        } catch (error) {
            console.error(error);
            return { success: false, message: error.response?.data?.message || 'Login failed' };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('branch_id');
        localStorage.removeItem('selected_branch_id');
        delete axios.defaults.headers.common['Authorization'];
        delete axios.defaults.headers.common['x-branch-id'];
        setUser(null);
    };

    const selectBranch = (branchId) => {
        if (user?.role === 'admin') {
            localStorage.setItem('selected_branch_id', branchId);
            axios.defaults.headers.common['x-branch-id'] = branchId;
            setUser(prev => ({ ...prev, selectedBranchId: branchId }));
        }
    };

    // Restore selected branch on load
    useEffect(() => {
        const savedSelectedBranch = localStorage.getItem('selected_branch_id');
        if (savedSelectedBranch && user?.role === 'admin') {
            axios.defaults.headers.common['x-branch-id'] = savedSelectedBranch;
            setUser(prev => ({ ...prev, selectedBranchId: savedSelectedBranch }));
        }
    }, [user?.role]); // Only run when user role is consolidated

    if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;

    return (
        <AuthContext.Provider value={{ user, login, logout, selectBranch }}>
            {children}
        </AuthContext.Provider>
    );
};

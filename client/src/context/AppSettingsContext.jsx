import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AppSettingsContext = createContext();

export const useAppSettings = () => {
    return useContext(AppSettingsContext);
};

export const AppSettingsProvider = ({ children }) => {
    // Global Settings from DB
    const [globalSettings, setGlobalSettings] = useState({
        logo_url: null,
        theme: 'light' // Default global theme
    });

    // Effective Theme (what the user actually sees)
    // Can be overridden by local storage for Managers
    const [theme, setTheme] = useState('light');
    const [loading, setLoading] = useState(true);

    const fetchSettings = async () => {
        try {
            const res = await axios.get('/api/settings');
            setGlobalSettings(res.data);

            // Determine initial theme
            // Priority: Local Storage (if exists) -> Global Setting -> Light
            const localTheme = localStorage.getItem('app_theme');
            if (localTheme) {
                setTheme(localTheme);
            } else {
                setTheme(res.data.theme || 'light');
            }
        } catch (error) {
            console.error("Error fetching settings:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    // Apply theme to document
    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(theme);
        // Also save to local storage if it's a manager specific override? 
        // For now, let's just save any theme change to local storage to persist session preference
        localStorage.setItem('app_theme', theme);
    }, [theme]);

    const updateGlobalSettings = async (formData) => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.put('/api/settings', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${token}`
                }
            });
            setGlobalSettings(res.data);
            // If the user hasn't manually overridden locally, update their current theme too?
            // Or maybe just let them decide. For Admin, typically they want to see the global change.
            // Let's update local theme to match global if they are editing global settings.
            setTheme(res.data.theme);
            return { success: true };
        } catch (error) {
            console.error("Error updating settings:", error);
            return { success: false, error: error.response?.data?.message || "Hata oluştu" };
        }
    };

    // Function for Managers/Users to toggle local theme without affecting global
    const toggleLocalTheme = () => {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    const value = {
        logoUrl: globalSettings.logo_url,
        globalTheme: globalSettings.theme,
        theme,
        setTheme, // Set specific theme
        toggleLocalTheme,
        updateGlobalSettings,
        loading
    };

    return (
        <AppSettingsContext.Provider value={value}>
            {!loading && children}
        </AppSettingsContext.Provider>
    );
};

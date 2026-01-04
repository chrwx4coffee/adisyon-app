import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { Save, Upload, Sun, Moon } from 'lucide-react';

const AdminSettings = () => {
    const { logoUrl, globalTheme, updateGlobalSettings } = useAppSettings();

    // Local state for form
    const [selectedTheme, setSelectedTheme] = useState(globalTheme);
    const [logoFile, setLogoFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(logoUrl);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setLogoFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        const formData = new FormData();
        formData.append('theme', selectedTheme);
        if (logoFile) {
            formData.append('logo', logoFile);
        }

        const result = await updateGlobalSettings(formData);

        if (result.success) {
            setMessage({ type: 'success', text: 'Ayarlar başarıyla güncellendi!' });
        } else {
            setMessage({ type: 'error', text: result.error });
        }
        setLoading(false);
    };

    return (
        <div className="max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold text-gray-800 mb-6 dark:text-gray-200">Uygulama Ayarları</h1>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">

                {message && (
                    <div className={`p-4 mb-6 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {message.text}
                    </div>
                )}

                <form onSubmit={handleSave} className="space-y-8">

                    {/* Logo Section */}
                    <div>
                        <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-4">Uygulama Logosu</h2>
                        <div className="flex items-start gap-6">
                            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 flex flex-col items-center justify-center w-40 h-40 bg-gray-50 dark:bg-gray-900">
                                {previewUrl ? (
                                    <div className="w-full h-full flex items-center justify-center overflow-hidden">
                                        {/* Use standard img tag since using public backend URL */}
                                        <img
                                            src={logoFile ? previewUrl : `http://localhost:3001${previewUrl}`}
                                            alt="Logo Preview"
                                            className="max-w-full max-h-full object-contain"
                                            onError={(e) => { e.target.src = '' }} // Hide if broken
                                        />
                                    </div>
                                ) : (
                                    <span className="text-gray-400 text-sm text-center">Logo Yok</span>
                                )}
                            </div>

                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Yeni Logo Yükle
                                </label>
                                <div className="flex items-center gap-3">
                                    <label className="cursor-pointer bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors flex items-center gap-2">
                                        <Upload className="w-4 h-4" />
                                        Dosya Seç
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept="image/*"
                                            onChange={handleFileChange}
                                        />
                                    </label>
                                    <span className="text-sm text-gray-500 dark:text-gray-400">
                                        {logoFile ? logoFile.name : 'Dosya seçilmedi'}
                                    </span>
                                </div>
                                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                    PNG, JPG veya SVG formatında, maksimum 2MB.
                                </p>
                            </div>
                        </div>
                    </div>

                    <hr className="border-gray-100 dark:border-gray-700" />

                    {/* Theme Section */}
                    <div>
                        <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-4">Varsayılan Tema</h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            <button
                                type="button"
                                onClick={() => setSelectedTheme('light')}
                                className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all ${selectedTheme === 'light'
                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-orange-500">
                                    <Sun className="w-6 h-6" />
                                </div>
                                <span className="font-medium text-gray-700 dark:text-gray-200">Aydınlık Mod</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setSelectedTheme('dark')}
                                className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all ${selectedTheme === 'dark'
                                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-gray-900 shadow-sm flex items-center justify-center text-blue-400">
                                    <Moon className="w-6 h-6" />
                                </div>
                                <span className="font-medium text-gray-700 dark:text-gray-200">Karanlık Mod</span>
                            </button>
                        </div>
                        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                            Bu ayar yeni kullanıcılar için varsayılan tema olacaktır. Şube müdürleri kendi oturumlarında temayı değiştirebilir.
                        </p>
                    </div>

                    <div className="flex justify-end pt-4">
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg flex items-center gap-2 font-medium transition-colors disabled:opacity-50"
                        >
                            <Save className="w-4 h-4" />
                            {loading ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
};

export default AdminSettings;

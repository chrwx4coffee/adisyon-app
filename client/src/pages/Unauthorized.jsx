import React from 'react';
import { Link } from 'react-router-dom';

const Unauthorized = () => {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-100">
            <h1 className="text-4xl font-bold text-red-600">Yetkisiz Erişim</h1>
            <p className="mt-4 text-gray-600">Bu sayfayı görüntülemek için yetkiniz yok.</p>
            <Link to="/" className="mt-8 text-blue-600 hover:text-blue-800">Giriş Sayfasına Dön</Link>
        </div>
    );
};
export default Unauthorized;

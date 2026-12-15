import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

import './styles/skillup-styles.css';

// SOLO PARA PRUEBAS: Simula 3 segundos de demora en todas las peticiones a la API
if (import.meta.env.DEV) {
    const originalFetch = window.fetch;

    window.fetch = async (...args) => {
        // await new Promise((resolve) => setTimeout(resolve, 3000));
        return originalFetch(...args);
    };
}

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <App />
            </AuthProvider>
        </BrowserRouter>
    </React.StrictMode>,
);

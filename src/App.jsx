import React, { useState, Suspense, lazy, useCallback, useEffect } from 'react';
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { usePersistedState } from './components/usePersistedState';
import { ThemeProvider } from './components/ThemeContext.jsx';
import LoginPage from './components/LoginPage.jsx';
import Modal from './components/Modal.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import {
    ADMINISTRATION_ACCESS_PERMISSION_KEYS,
    CLIENT_ACCESS_PERMISSION_KEYS,
    QUOTE_ACCESS_PERMISSION_KEYS,
    STOCK_ACCESS_PERMISSION_KEYS,
} from './constants/permissions.js';
import { getCurrentSession } from './api/auth.js';
import { SESSION_EXPIRED_EVENT } from './api/http.js';

const SESSION_CHECK_INTERVAL_MS = 30_000;

// Lazy load pages for better initial performance
const HomePage = lazy(() => import('./HomePage.jsx'));
const StockControl = lazy(() => import('./components/StockControl.jsx'));
const VendasPage = lazy(() => import('./components/VendasPage.jsx'));
const ClientesPage = lazy(() => import('./components/ClientesPage.jsx'));
const BudgetPage = lazy(() => import('./components/BudgetPage.jsx'));
const AdminPage = lazy(() => import('./AdminPage.jsx'));
const EstoqueProvider = lazy(() => import('./components/EstoqueContext.jsx').then(module => ({
    default: module.EstoqueProvider,
})));

const AppContent = () => {
    const [currentUser, setCurrentUser] = usePersistedState('boycell-currentUser', null);
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const navigate = useNavigate();

    const handleLogin = ({ user, token }) => {
        localStorage.setItem('boycell-token', token); // Salva o token
        setCurrentUser(user);
        setIsLoginModalOpen(false);
        // Admin/root goes to stock control, vendedor goes to sales page
        if (['admin', 'root'].includes(user.role)) {
            navigate('/estoque');
        } else {
            navigate('/vendas'); // Fallback para outros papéis futuros
        }
    };

    const handleLogout = useCallback(() => {
        localStorage.removeItem('boycell-token'); // Remove o token
        setCurrentUser(null);
        navigate('/');
    }, [navigate, setCurrentUser]);

    useEffect(() => {
        window.addEventListener(SESSION_EXPIRED_EVENT, handleLogout);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleLogout);
    }, [handleLogout]);

    useEffect(() => {
        if (!currentUser) return undefined;

        let isCheckingSession = false;
        const checkSession = async () => {
            if (isCheckingSession) return;
            if (!localStorage.getItem('boycell-token')) {
                handleLogout();
                return;
            }

            isCheckingSession = true;
            try {
                const { user } = await getCurrentSession();
                setCurrentUser(previous => {
                    if (!previous) return previous;
                    const permissionsUnchanged = JSON.stringify(previous.permissions) === JSON.stringify(user.permissions);
                    if (previous.role === user.role && previous.name === user.name && permissionsUnchanged) {
                        return previous;
                    }
                    return { ...previous, ...user };
                });
            } catch (error) {
                if (error.status !== 401) {
                    console.error('Erro ao validar sessão:', error);
                }
            } finally {
                isCheckingSession = false;
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') checkSession();
        };
        const intervalId = window.setInterval(checkSession, SESSION_CHECK_INTERVAL_MS);
        window.addEventListener('focus', checkSession);
        document.addEventListener('visibilitychange', handleVisibilityChange);
        checkSession();

        return () => {
            window.clearInterval(intervalId);
            window.removeEventListener('focus', checkSession);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [currentUser?.id, handleLogout, setCurrentUser]);

    const LoadingFallback = () => (
        <div className="flex justify-center items-center h-screen bg-white dark:bg-gray-950 text-gray-800 dark:text-white text-xl">
          Carregando...
        </div>
    );

    return (
        <>
            <Toaster position="top-right" toastOptions={{ className: 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white', style: { background: 'transparent', boxShadow: 'none' } }} />
            <Suspense fallback={<LoadingFallback />}>
                <Routes>
                    <Route path="/" element={<HomePage onLoginClick={() => setIsLoginModalOpen(true)} />} />

                    <Route element={<ProtectedRoute user={currentUser} redirectPath="/" />}>
                        <Route element={<ProtectedRoute user={currentUser} requiredPermission={QUOTE_ACCESS_PERMISSION_KEYS} redirectPath="/vendas" />}>
                            <Route path="/orcamento" element={
                                <BudgetPage
                                    onLogout={handleLogout}
                                    currentUser={currentUser}
                                />
                            } />
                        </Route>

                        <Route element={<EstoqueProvider currentUser={currentUser} />}>
                            {/* Acessível por todos os usuários logados */}
                            <Route path="/vendas" element={
                                <VendasPage
                                    onLogout={handleLogout}
                                    currentUser={currentUser}
                                />
                            } />

                            <Route element={<ProtectedRoute user={currentUser} requiredPermission={STOCK_ACCESS_PERMISSION_KEYS} redirectPath="/vendas" />}>
                                <Route path="/estoque" element={<StockControl onLogout={handleLogout} currentUser={currentUser} />} />
                            </Route>
                            <Route element={<ProtectedRoute user={currentUser} requiredPermission={CLIENT_ACCESS_PERMISSION_KEYS} redirectPath="/vendas" />}>
                                <Route path="/clientes" element={<ClientesPage onLogout={handleLogout} currentUser={currentUser} />} />
                            </Route>
                            <Route element={<ProtectedRoute user={currentUser} requiredPermission={ADMINISTRATION_ACCESS_PERMISSION_KEYS} redirectPath="/vendas" />}>
                                <Route path="/admin" element={<AdminPage onLogout={handleLogout} currentUser={currentUser} />} />
                            </Route>
                        </Route>
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                <LoginModalWrapper
                    isOpen={isLoginModalOpen}
                    onClose={() => setIsLoginModalOpen(false)}
                    onLogin={handleLogin}
                />
            </Suspense>
        </>
    );
};

const LoginModalWrapper = ({ isOpen, onClose, onLogin }) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose}>
            <LoginPage onLogin={onLogin} />
        </Modal>
    );
}

const App = () => {
    return (
        <div className="bg-gray-100 dark:bg-gray-950">
            <ThemeProvider>
                <AppContent />
            </ThemeProvider>
        </div>
    );
};

export default App;
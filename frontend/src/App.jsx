
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './App.css'
import Navbar from './components/Navbar'
import Manager from './components/Manager'
import Register from './pages/Register'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import Settings from './pages/Settings'
import Profile from './pages/Profile'

import { useEffect, useState } from 'react'
import apiRequest from './api'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'

const RecoveryRoute = ({ loading }) => {
    const location = useLocation();

    if (loading) return null;

    const validNavigation =
        location.state?.fromLogin || location.state?.fromSettings;

    if (!validNavigation) {
        return <Navigate to="/login" replace />;
    }

    return <ForgotPassword />;
};

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [vaultKey, setVaultKey] = useState(null);

    const [autoLockTimeout, setAutoLockTimeout] = useState(
        () => localStorage.getItem('passvaultAutoLock') || '5'
    );

    const updateUser = (userData, key) => {
        setUser(userData);
        setVaultKey(key);
    };

    const handleLogout = async () => {
        try {
            await apiRequest('/auth/logout', {
                method: 'POST'
            });
        } catch (error) {
            console.error('Logout failed:', error.message);
        } finally {
            setUser(null);
            setVaultKey(null);
        }
    };

    useEffect(() => {
        const checkSession = async () => {
            try {
                const userData = await apiRequest('/auth/me');
                setUser(userData.user);
            } catch (error) {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkSession();
    }, []);

    // Save automatic logout preference
    useEffect(() => {
        localStorage.setItem('passvaultAutoLock', autoLockTimeout);
    }, [autoLockTimeout]);

    // Remote session validation
    useEffect(() => {
        if (!user) return;

        let checking = false;

        const validateSession = async () => {
            if (checking) return;

            checking = true;

            try {
                await apiRequest('/auth/me');
            } catch (error) {
                if (error.status === 401) {
                    setUser(null);
                    setVaultKey(null);
                } else {
                    console.error(
                        'Session validation failed:',
                        error.message
                    );
                }
            } finally {
                checking = false;
            }
        };

        const interval = setInterval(validateSession, 3000);

        const handleVisibilityChange = () => {
            if (!document.hidden) {
                validateSession();
            }
        };

        document.addEventListener(
            'visibilitychange',
            handleVisibilityChange
        );

        return () => {
            clearInterval(interval);

            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange
            );
        };
    }, [user]);

    // Automatic logout after inactivity
    useEffect(() => {
        if (!user) return;

        let timer;
        let loggingOut = false;

        const logoutForInactivity = async () => {
            if (loggingOut) return;

            loggingOut = true;

            try {
                await apiRequest('/auth/logout', {
                    method: 'POST'
                });
            } catch (error) {
                console.error(
                    'Automatic logout failed:',
                    error.message
                );
            } finally {
                setUser(null);
                setVaultKey(null);
            }
        };

        const resetTimer = () => {
            clearTimeout(timer);

            if (autoLockTimeout === 'immediately') return;

            timer = setTimeout(
                logoutForInactivity,
                Number(autoLockTimeout) * 60 * 1000
            );
        };

        const handleVisibilityChange = () => {
            if (
                autoLockTimeout === 'immediately' &&
                document.hidden
            ) {
                logoutForInactivity();
            }
        };

        const events = [
            'mousemove',
            'mousedown',
            'click',
            'scroll',
            'keydown',
            'touchstart'
        ];

        events.forEach(event => {
            window.addEventListener(event, resetTimer);
        });

        document.addEventListener(
            'visibilitychange',
            handleVisibilityChange
        );

        resetTimer();

        return () => {
            clearTimeout(timer);

            events.forEach(event => {
                window.removeEventListener(event, resetTimer);
            });

            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange
            );
        };
    }, [user, autoLockTimeout]);

    return (
        <BrowserRouter>
            <Routes>

                <Route
                    path="/"
                    element={<Navigate to="/vault" replace />}
                />

                <Route
                    path="/vault"
                    element={
                        <ProtectedRoute user={user} loading={loading}>
                            <>
                                <Navbar />
                                <Manager vaultKey={vaultKey} />
                            </>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/settings"
                    element={
                        <ProtectedRoute user={user} loading={loading}>
                            <>
                                <Navbar />
                                <Settings
                                    autoLockTimeout={autoLockTimeout}
                                    setAutoLockTimeout={setAutoLockTimeout}
                                />
                            </>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute user={user} loading={loading}>
                            <>
                                <Navbar />
                                <Profile
                                    user={user}
                                    onLogout={handleLogout}
                                />
                            </>
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/login"
                    element={
                        <GuestRoute user={user} loading={loading}>
                            <Login onLogin={updateUser} />
                        </GuestRoute>
                    }
                />

                <Route
                    path="/register"
                    element={
                        <GuestRoute user={user} loading={loading}>
                            <Register />
                        </GuestRoute>
                    }
                />

                <Route
                    path="/forgot-password"
                    element={<RecoveryRoute loading={loading} />}
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;

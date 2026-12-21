
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import apiRequest from '../api';

const Settings = ({ autoLockTimeout, setAutoLockTimeout }) => {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [loginHistory, setLoginHistory] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  const fetchSessions = async () => {
    try {
      setSessionError('');
      const data = await apiRequest('/auth/sessions');

      setSessions(
        [...data.sessions].sort((a, b) => {
          if (a.isCurrent) return -1;
          if (b.isCurrent) return 1;
          return new Date(b.loginAt) - new Date(a.loginAt);
        })
      );
    } catch (error) {
      setSessionError(error.message || 'Could not load sessions');
    } finally {
      setLoadingSessions(false);
    }
  };

  const fetchLoginHistory = async () => {
    try {
      setHistoryError('');
      const data = await apiRequest('/auth/sessions/history');
      setLoginHistory(data.history);
    } catch (error) {
      setHistoryError(error.message || 'Could not load login history');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    fetchLoginHistory();
  }, []);

  const handleRevoke = async (sessionRef) => {
    try {
      setActionLoading(sessionRef);

      await apiRequest(`/auth/sessions/${sessionRef}`, {
        method: 'DELETE'
      });

      await fetchSessions();
    } catch (error) {
      setSessionError(error.message || 'Could not revoke session');
    } finally {
      setActionLoading('');
    }
  };

  const handleLogoutOthers = async () => {
    try {
      setActionLoading('others');

      await apiRequest('/auth/sessions/logout-others', {
        method: 'POST'
      });

      await fetchSessions();
    } catch (error) {
      setSessionError(error.message || 'Could not revoke other sessions');
    } finally {
      setActionLoading('');
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Unknown';
    return new Date(date).toLocaleString();
  };

  return (
    <main className="min-h-screen bg-[#0B1020] px-4 py-8 sm:px-8 text-white">
      <div className="mx-auto max-w-3xl">

        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold">
            Settings
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Manage your security and vault preferences.
          </p>
        </div>

        <div className="flex flex-col gap-6">

          {/* Security */}
          <section className="rounded-xl border border-white/10 bg-[#151A35] p-5 sm:p-6">
            <h2 className="text-lg font-semibold mb-4">
              Security
            </h2>

            <button
              onClick={() => navigate('/forgot-password', {
                state: { fromSettings: true }
              })}
              className="w-full flex items-center justify-between gap-4 border-t border-white/10 py-4 text-left group"
            >
              <div>
                <p className="font-medium">Account Recovery</p>
                <p className="mt-1 text-xs text-gray-400">
                  Reset your master password or permanently destroy your vault.
                </p>
              </div>

              <span className="shrink-0 text-sm text-purple-400 group-hover:text-purple-300">
                Manage →
              </span>
            </button>

            {/* Active Sessions */}
            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="font-medium">Active Sessions</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Manage devices currently signed into your account.
                  </p>
                </div>

                <button
                  onClick={fetchSessions}
                  disabled={loadingSessions || !!actionLoading}
                  className="text-sm text-purple-400 hover:text-purple-300 disabled:opacity-50"
                >
                  Refresh
                </button>
              </div>

              {loadingSessions ? (
                <p className="text-sm text-gray-400">
                  Loading sessions...
                </p>
              ) : sessionError ? (
                <p className="text-sm text-red-400">
                  {sessionError}
                </p>
              ) : sessions.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No active sessions found.
                </p>
              ) : (
                <div className="flex flex-col gap-3">

                  {sessions.map((session) => (
                    <div
                      key={session.sessionRef}
                      className="rounded-lg border border-white/10 bg-[#0B1020] p-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium">
                              {session.browser} · {session.os}
                            </p>

                            {session.isCurrent && (
                              <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs text-green-400">
                                Current device
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-gray-400">
                            {session.device}
                          </p>

                          <div className="mt-3 space-y-1 text-xs text-gray-400">
                            <p>IP address: {session.ipAddress}</p>
                            <p>Signed in: {formatDate(session.loginAt)}</p>
                            <p>Last active: {formatDate(session.lastActiveAt)}</p>
                          </div>
                        </div>

                        {!session.isCurrent && (
                          <button
                            onClick={() => handleRevoke(session.sessionRef)}
                            disabled={!!actionLoading}
                            className="self-start rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                          >
                            {actionLoading === session.sessionRef
                              ? 'Revoking...'
                              : 'Revoke'}
                          </button>
                        )}

                      </div>
                    </div>
                  ))}

                  {sessions.some(session => !session.isCurrent) && (
                    <button
                      onClick={handleLogoutOthers}
                      disabled={!!actionLoading}
                      className="self-start mt-2 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {actionLoading === 'others'
                        ? 'Logging out...'
                        : 'Log out all other devices'}
                    </button>
                  )}

                </div>
              )}
            </div>

            {/* Login History */}
            <div className="border-t border-white/10 pt-4 mt-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <p className="font-medium">Recent Login History</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Your last 5 successful login attempts.
                  </p>
                </div>

                <button
                  onClick={fetchLoginHistory}
                  disabled={loadingHistory}
                  className="text-sm text-purple-400 hover:text-purple-300 disabled:opacity-50"
                >
                  Refresh
                </button>
              </div>

              {loadingHistory ? (
                <p className="text-sm text-gray-400">
                  Loading login history...
                </p>
              ) : historyError ? (
                <p className="text-sm text-red-400">
                  {historyError}
                </p>
              ) : loginHistory.length === 0 ? (
                <p className="text-sm text-gray-400">
                  No login history available.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {loginHistory.map((entry, index) => (
                    <div
                      key={`${entry.loginAt}-${index}`}
                      className="rounded-lg border border-white/10 bg-[#0B1020] p-4"
                    >
                      <p className="font-medium text-sm">
                        {entry.browser} · {entry.os}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {entry.device}
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-gray-400">
                        <p>IP address: {entry.ipAddress}</p>
                        <p>Logged in: {formatDate(entry.loginAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </section>

          {/* Vault */}
          <section className="rounded-xl border border-white/10 bg-[#151A35] p-5 sm:p-6">
            <h2 className="text-lg font-semibold mb-4">
              Vault
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="font-medium">Automatic Lock</p>
                <p className="mt-1 text-xs text-gray-400">
                  Automatically log out after inactivity.
                </p>
              </div>

              <select
                value={autoLockTimeout}
                onChange={(e) => setAutoLockTimeout(e.target.value)}
                className="w-full sm:w-40 rounded-lg border border-white/10 bg-[#0B1020] px-3 py-2 text-sm text-gray-300 outline-none focus:border-purple-500"
              >
                <option value="immediately">Immediately</option>
                <option value="1">1 minute</option>
                <option value="5">5 minutes</option>
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
              </select>
            </div>
          </section>

        </div>
      </div>
    </main>
  );
};

export default Settings;


import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ user, loading, children }) => {
    if (loading) {
        return (
            <main className="min-h-screen flex items-center justify-center px-4">
                <div className="fixed inset-0 -z-10 [background:radial-gradient(125%_125%_at_50%_10%,#000_40%,#63e_100%)]"></div>

                <div className="flex flex-col items-center text-center">

                    <div className="relative w-28 h-28 flex items-center justify-center mb-7">

                        <div className="absolute inset-0 rounded-full bg-violet-500/10 animate-pulse"></div>

                        <div className="security-float relative z-10 w-20 h-20 rounded-2xl border border-violet-400/30 bg-[#1B2238] flex items-center justify-center shadow-[0_0_35px_rgba(139,92,246,0.2)]">

                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="42"
                                height="42"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-violet-400"
                            >
                                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                                <path d="m9 12 2 2 4-4" />
                            </svg>
                        </div>

                        <span className="security-spark security-spark-one">✦</span>
                        <span className="security-spark security-spark-two">✧</span>
                        <span className="security-spark security-spark-three">·</span>

                    </div>

                    <h2 className="text-xl font-semibold text-gray-100">
                        Securing your vault
                    </h2>

                    <p className="text-sm text-gray-400 mt-2">
                        Checking authentication...
                    </p>

                    <div className="flex items-center gap-2 mt-5">
                        <span className="loading-dot"></span>
                        <span className="loading-dot"></span>
                        <span className="loading-dot"></span>
                    </div>

                </div>
            </main>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

export default ProtectedRoute;

import { createContext, useState, useEffect } from "react";
import { login, register, logout, getme } from "./services/auth.api";

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const getAndSetUser = async () => {
            try {
                const data = await getme();
                if (data && data.user) {
                    setUser(data.user);
                } else {
                    setUser(null);
                }
            } catch {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };
        getAndSetUser();
    }, []);

    const handleLogin = async ({ email, password }) => {
        setLoading(true);
        try {
            const data = await login({ email, password });
            if (data?.user) {
                setUser(data.user);
                return { success: true, user: data.user };
            }
            return { success: false, message: data?.message || "Login failed" };
        } catch (err) {
            const message = err?.response?.data?.message || err.message || "Login failed";
            return { success: false, message };
        } finally {
            setLoading(false);
        }
    };

    const handleregister = async ({ username, email, password }) => {
        setLoading(true);
        try {
            const data = await register({ username, email, password });
            if (data?.user) {
                setUser(data.user);
                return { success: true, user: data.user };
            }
            return { success: false, message: data?.message || "Registration failed" };
        } catch (err) {
            const message = err?.response?.data?.message || err.message || "Registration failed";
            return { success: false, message };
        } finally {
            setLoading(false);
        }
    };

    const handlelogout = async () => {
        setLoading(true);
        try {
            await logout();
            setUser(null);
            return { success: true };
        } catch {
            setUser(null);
            return { success: true };
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                setLoading,
                handleLogin,
                handleregister,
                handlelogout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
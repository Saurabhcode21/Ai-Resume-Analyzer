import axios from "axios";

const API_BASE_URL =
    import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? "" : "http://localhost:3000");

export const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true
});

// Attach Authorization header if token exists in localStorage
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Register API
export async function register({ username, email, password }) {
    const response = await api.post("/api/auth/register", {
        username,
        email,
        password
    });
    if (response.data?.token) {
        localStorage.setItem("token", response.data.token);
    }
    return response.data;
}

// Login API
export async function login({ email, password }) {
    const response = await api.post("/api/auth/login", {
        email,
        password
    });
    if (response.data?.token) {
        localStorage.setItem("token", response.data.token);
    }
    return response.data;
}

// Logout API
export async function logout() {
    try {
        const response = await api.post("/api/auth/logout");
        localStorage.removeItem("token");
        return response.data;
    } catch {
        // Fallback to GET if needed
        const response = await api.get("/api/auth/logout");
        localStorage.removeItem("token");
        return response.data;
    }
}

// GET-ME API
export async function getme() {
    const response = await api.get("/api/auth/getme");
    return response.data;
}

// Forgot Password API
export async function forgotPassword({ email }) {
    const response = await api.post("/api/auth/forgot-password", { email });
    return response.data;
}

// Reset Password API
export async function resetPassword({ token, password, confirmPassword }) {
    const response = await api.post(`/api/auth/reset-password/${token}`, {
        password,
        confirmPassword
    });
    return response.data;
}
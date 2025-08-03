import { createContext, useContext, useEffect, useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState({
        token: '',
        userId: '',
        role: '',
    });
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for token in localStorage or sessionStorage on mount
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (token) {
            try {
                // Decode JWT token to extract userId and role
                const decoded = jwtDecode(token);
                const { id, role } = decoded;

                // Validate token structure
                if (!id || !role) {
                    throw new Error('Invalid token payload');
                }

                // Check token expiration
                const currentTime = Date.now() / 1000; // Convert to seconds
                if (decoded.exp < currentTime) {
                    localStorage.removeItem('token');
                    sessionStorage.removeItem('token');
                    localStorage.removeItem('userId');
                    localStorage.removeItem('role');
                    throw new Error('Token expired');
                }

                // Set axios default header
                axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                setUser({ token, userId: id, role });
                setIsAuthenticated(true);
            } catch (error) {
                console.error('Token Validation Error:', error.message);
                localStorage.removeItem('token');
                sessionStorage.removeItem('token');
                localStorage.removeItem('userId');
                localStorage.removeItem('role');
                setUser({ token: '', userId: '', role: '' });
                setIsAuthenticated(false);
                delete axios.defaults.headers.common['Authorization'];
            }
        }
        setLoading(false);
    }, []);

    const login = (token, userId, role) => {
        try {
            // Decode JWT token to verify structure
            const decoded = jwtDecode(token);
            if (!decoded.id || !decoded.role) {
                throw new Error('Invalid token payload');
            }

            // Check token expiration
            const currentTime = Date.now() / 1000; // Convert to seconds
            if (decoded.exp < currentTime) {
                throw new Error('Token expired');
            }

            // Store token and user data in localStorage or sessionStorage
            // This will be handled by the calling component (OtpVerification.jsx)
            // Set axios default header
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            setUser({ token, userId, role });
            setIsAuthenticated(true);
        } catch (error) {
            console.error('Login Error:', error.message);
            localStorage.removeItem('token');
            sessionStorage.removeItem('token');
            localStorage.removeItem('userId');
            localStorage.removeItem('role');
            setUser({ token: '', userId: '', role: '' });
            setIsAuthenticated(false);
            delete axios.defaults.headers.common['Authorization'];
            throw error;
        }
    };

    const logout = () => {
        // Clear localStorage and sessionStorage
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('role');
        setUser({ token: '', userId: '', role: '' });
        setIsAuthenticated(false);
        delete axios.defaults.headers.common['Authorization'];
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/auth/auth.service.js";

import { AuthContext } from "./auth-context.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = authService.getStoredToken();
    const storedUser = authService.getStoredUser();
    return token && storedUser ? storedUser : null;
  });
  const loading = false;
  const navigate = useNavigate();

  const register = async (userData) => {
    const { user } = await authService.register(userData);
    return { success: true, user };
  };

  const login = async (credentials) => {
    const { user } = await authService.login(credentials);
    setUser(user);
    return { success: true };
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    navigate("/auth");
  };

  const value = {
    user,
    loading,
    register,
    login,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

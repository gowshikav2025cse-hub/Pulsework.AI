
import { createContext, useContext, useEffect, useState } from "react";
import api from "../api.js";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

function readStoredAuth() {
  const token = localStorage.getItem("pw_token");
  const storedUser = localStorage.getItem("pw_user");

  if (!token || !storedUser) {
    localStorage.removeItem("pw_user");
    localStorage.removeItem("pw_token");
    return { user: null, token: null };
  }

  try {
    return { user: JSON.parse(storedUser), token };
  } catch {
    localStorage.removeItem("pw_user");
    localStorage.removeItem("pw_token");
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  useEffect(() => {
    const clearSession = () => {
      localStorage.removeItem("pw_user");
      localStorage.removeItem("pw_token");
      setAuth({ user: null, token: null });
    };

    window.addEventListener("pulseworks:auth-expired", clearSession);
    return () => window.removeEventListener("pulseworks:auth-expired", clearSession);
  }, []);

  const save = (user, token) => {
    if (!user || !token) {
      localStorage.removeItem("pw_user");
      localStorage.removeItem("pw_token");
      setAuth({ user: null, token: null });
      return;
    }

    localStorage.setItem("pw_user", JSON.stringify(user));
    localStorage.setItem("pw_token", token);
    setAuth({ user, token });
  };

  const login = async (email, password) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      if (!data.user || !data.token) throw new Error("The login response is missing user authentication data");
      save(data.user, data.token);
      return data.user;
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || "Unable to log in");
    }
  };

  const register = async (email, password, name) => {
    try {
      const { data } = await api.post("/auth/register", { name, email, password });
      if (!data.user || !data.token) throw new Error("The signup response is missing user authentication data");
      save(data.user, data.token);
      return data.user;
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || "Unable to create account");
    }
  };

  const logout = () => save(null, null);

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        token: auth.token,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

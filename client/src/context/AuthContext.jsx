import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../services/api";
import { connectSocket, disconnectSocket } from "../services/socket";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnread = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications");
      setUnreadNotifications(data.unreadCount || 0);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("tb_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data.user);
      const sock = connectSocket(token);
      if (sock) {
        sock.off("notification:new");
        sock.on("notification:new", () => {
          setUnreadNotifications((c) => c + 1);
        });
      }
      await refreshUnread();
    } catch {
      localStorage.removeItem("tb_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshUnread]);

  useEffect(() => {
    loadUser();
    return () => disconnectSocket();
  }, [loadUser]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("tb_token", data.token);
    setUser(data.user);
    const sock = connectSocket(data.token);
    if (sock) {
      sock.off("notification:new");
      sock.on("notification:new", () => setUnreadNotifications((c) => c + 1));
    }
    await refreshUnread();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("tb_token", data.token);
    setUser(data.user);
    connectSocket(data.token);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("tb_token");
    disconnectSocket();
    setUser(null);
    setUnreadNotifications(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        logout,
        unreadNotifications,
        setUnreadNotifications,
        refreshUnread,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

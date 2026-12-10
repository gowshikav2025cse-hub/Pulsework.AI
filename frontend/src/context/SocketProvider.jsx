import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createSocket } from "../socket.js";
import { useAuth } from "./AuthProvider.jsx";

const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const { token } = useAuth();
  const socketRef = useRef(null);
  const [connectionSession, setConnectionSession] = useState({ token: null, status: "disconnected" });
  const [eventSession, setEventSession] = useState({ token: null, items: [] });
  const [activity, setActivity] = useState([]);
  const [notificationSession, setNotificationSession] = useState({ token: null, items: [] });
  const connectionState = !token
    ? "disconnected"
    : connectionSession.token === token
      ? connectionSession.status
      : "connecting";
  const events = token && eventSession.token === token ? eventSession.items : [];
  const notifications = token && notificationSession.token === token ? notificationSession.items : [];
  const addActivity = useCallback((text) => {
    setActivity((current) => [{ id: Date.now(), text, time: "just now" }, ...current].slice(0, 20));
  }, []);
  const addEvent = useCallback((name, payload = null) => {
    setEventSession((current) => ({
      token,
      items: [
        { id: `${Date.now()}-${Math.random()}`, name, payload, time: new Date().toISOString() },
        ...(current.token === token ? current.items : []),
      ].slice(0, 20),
    }));
  }, [token]);
  const setNotifications = useCallback((update) => {
    setNotificationSession((current) => {
      const currentItems = current.token === token ? current.items : [];
      return {
        token,
        items: typeof update === "function" ? update(currentItems) : update,
      };
    });
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;

    const client = createSocket(token);
    socketRef.current = client;
    const onConnect = () => {
      setConnectionSession({ token, status: "connected" });
      addEvent("connect");
    };
    const onDisconnect = (reason) => {
      setConnectionSession({ token, status: "disconnected" });
      addEvent("disconnect", { reason });
    };
    const onConnectError = (error) => {
      setConnectionSession({ token, status: "error" });
      addEvent("connect_error", { message: error.message });
    };
    const onReceiveMessage = (payload) => {
      addEvent("receive_message", payload);
      setNotifications((current) => [
        { id: `${Date.now()}-${Math.random()}`, message: "Realtime message received" },
        ...current,
      ].slice(0, 20));
    };

    client.on("connect", onConnect);
    client.on("disconnect", onDisconnect);
    client.on("connect_error", onConnectError);
    client.on("receive_message", onReceiveMessage);
    client.connect();

    return () => {
      client.off("connect", onConnect);
      client.off("disconnect", onDisconnect);
      client.off("connect_error", onConnectError);
      client.off("receive_message", onReceiveMessage);
      client.disconnect();
      if (socketRef.current === client) socketRef.current = null;
    };
  }, [token, addEvent, setNotifications]);

  const connectSocket = useCallback(() => socketRef.current?.connect(), []);
  const disconnectSocket = useCallback(() => socketRef.current?.disconnect(), []);
  const sendMessage = useCallback((message) => {
    if (!socketRef.current?.connected) {
      throw new Error("Connect to the realtime server before sending a message.");
    }
    socketRef.current.emit("send_message", { message });
  }, []);

  const clearEvents = useCallback(() => setEventSession({ token, items: [] }), [token]);

  return (
    <SocketContext.Provider value={{
      hasSession: Boolean(token),
      connectSocket,
      disconnectSocket,
      connectionStatus: connectionState,
      connected: connectionState === "connected",
      events,
      clearEvents,
      sendMessage,
      activity,
      addActivity,
      notifications,
      setNotifications,
    }}>
      {children}
    </SocketContext.Provider>
  );
}
import { useSocket } from "../context/SocketProvider.jsx";

export default function ConnectionManager() {
  const { hasSession, connectionStatus, connected, connectSocket, disconnectSocket } = useSocket();

  return (
    <div className="mb-4 flex gap-2">
      <button
        type="button"
        className="btn-primary"
        onClick={connectSocket}
        disabled={!hasSession || connected || connectionStatus === "connecting"}
      >
        Connect
      </button>
      <button
        type="button"
        className="btn-ghost border border-line"
        onClick={disconnectSocket}
        disabled={!hasSession || connectionStatus === "disconnected"}
      >
        Disconnect
      </button>
    </div>
  );
}
import { useSocket } from "../context/SocketProvider.jsx";

const statusLabels = {
  connected: "Connected",
  connecting: "Connecting",
  disconnected: "Disconnected",
  error: "Connection error",
};

export default function ConnectionState() {
  const { connectionStatus } = useSocket();
  const connected = connectionStatus === "connected";

  return (
    <p className="mb-3 flex items-center gap-2 text-sm" role="status" aria-live="polite">
      <span
        className={`h-2 w-2 rounded-full ${connected ? "bg-moss" : "bg-gold"}`}
        aria-hidden="true"
      />
      {statusLabels[connectionStatus] || statusLabels.disconnected}
    </p>
  );
}
import { useState } from "react";
import { useSocket } from "../context/SocketProvider.jsx";

export default function MyForm() {
  const { connected, sendMessage } = useSocket();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submitMessage = (event) => {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (!trimmedMessage) return;

    try {
      sendMessage(trimmedMessage);
      setMessage("");
      setError("");
    } catch (sendError) {
      setError(sendError.message);
    }
  };

  return (
    <form className="mt-4 border-t border-line pt-4" onSubmit={submitMessage}>
      <label htmlFor="socket-message" className="mb-2 block text-xs font-semibold">
        Send a realtime test message
      </label>
      <div className="flex gap-2">
        <input
          id="socket-message"
          className="input"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={500}
          placeholder="Type a message"
        />
        <button type="submit" className="btn-primary whitespace-nowrap" disabled={!connected || !message.trim()}>
          Send
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-burgundy" role="alert">{error}</p>}
    </form>
  );
}
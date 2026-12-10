import { useSocket } from "../context/SocketProvider.jsx";

export default function Events() {
  const { events, clearEvents } = useSocket();

  return (
    <section className="mt-5 border-t border-line pt-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">Socket events</h3>
        <button type="button" className="btn-ghost px-2 py-1 text-xs" onClick={clearEvents} disabled={!events.length}>
          Clear
        </button>
      </div>
      {events.length === 0 ? (
        <p className="text-xs text-ash">Connection and message events will appear here.</p>
      ) : (
        <ol className="max-h-64 space-y-3 overflow-auto" aria-live="polite">
          {events.map((event) => (
            <li key={event.id} className="border-b border-paper pb-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold">{event.name}</span>
                <time className="text-[10px] text-ash" dateTime={event.time}>
                  {new Date(event.time).toLocaleTimeString()}
                </time>
              </div>
              {event.payload !== null && (
                <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded bg-paper p-2 text-xs">
                  {JSON.stringify(event.payload, null, 2)}
                </pre>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
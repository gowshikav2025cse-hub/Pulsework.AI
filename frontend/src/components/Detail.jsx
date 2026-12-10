import { useRef, useState } from "react";
import { api } from "../lib/Api.js";
import { useToast } from "./Ui.jsx";

const MAX = 5 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_TYPES = ["image/png", "image/jpeg"];

function formatSize(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function AttachmentList({ files }) {
  if (files.length === 0) {
    return <p className="text-xs text-ash">No files uploaded yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {files.map((f) => (
        <li key={f.publicId} className="flex items-center gap-3 rounded-md border border-line px-3 py-2 text-xs">
          {f.mimeType.startsWith("image/") && (
            <img className="h-12 w-12 rounded object-cover" src={f.url} alt={f.originalName} />
          )}
          <div className="min-w-0">
            <a className="font-semibold underline" href={f.url} target="_blank" rel="noreferrer">
              {f.originalName}
            </a>
            <p className="mt-1 text-ash">{formatSize(f.size)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function AttachmentUploader({ taskId, attachments, onUploaded }) {
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const input = useRef(null);
  const toast = useToast();

  const add = async (list) => {
    if (uploading || list.length === 0) return;
    if (list.length > MAX_FILES) {
      toast(`Choose up to ${MAX_FILES} files at a time.`, "error");
      return;
    }

    const accepted = [];
    for (const f of list) {
      if (!ALLOWED_TYPES.includes(f.type)) toast(`${f.name}: only PNG or JPG files are allowed.`, "error");
      else if (f.size > MAX) toast(`${f.name}: larger than 5 MB`, "error");
      else accepted.push(f);
    }
    if (accepted.length === 0) return;

    setPendingFiles(accepted);
    setUploading(true);
    try {
      const result = await api.uploadTaskAttachments(taskId, accepted);
      onUploaded(result.attachments);
      toast("Files uploaded");
    } catch (error) {
      toast(error.response?.data?.message || "Could not upload files.", "error");
    } finally {
      setPendingFiles([]);
      setUploading(false);
    }
  };

  const selectFiles = (event) => {
    const selected = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    void add(selected);
  };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-bold">Attachments</h2>
        <button
          type="button"
          className="btn-primary"
          onClick={() => input.current?.click()}
          disabled={uploading}
        >
          {uploading ? "Uploading..." : "Add File"}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg"
        multiple
        hidden
        onChange={selectFiles}
      />
      <AttachmentList files={attachments} />
      {pendingFiles.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs text-ash" aria-live="polite">
          {pendingFiles.map((file) => (
            <li key={`${file.name}-${file.lastModified}`}>Uploading {file.name}...</li>
          ))}
        </ul>
      )}
      <div
        className="mt-3 rounded-md border border-dashed border-line bg-paper p-8 text-center text-xs text-ash"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); void add(Array.from(e.dataTransfer.files)); }}
      >
        Drop PNG / JPG files here (max 5 MB each, up to 5 at a time)
      </div>
    </section>
  );
}

export function AiTaskInsightsPanel({ taskId }) {
  const [insight, setInsight] = useState(null);
  const [insightError, setInsightError] = useState("");
  const [insightAction, setInsightAction] = useState("");
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState(null);
  const [askError, setAskError] = useState("");
  const [asking, setAsking] = useState(false);

  const runInsight = async (label) => {
    setInsightAction(label);
    setInsightError("");
    try {
      const result = await api.summarise(taskId);
      setInsight({ label, text: result.summary });
    } catch (error) {
      setInsightError(error.response?.data?.message || error.message || "Could not analyze this task.");
    } finally {
      setInsightAction("");
    }
  };

  const ask = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setAsking(true);
    setAskError("");
    try {
      setAnswer(await api.askDocuments(taskId, q.trim()));
    } catch (error) {
      setAskError(error.response?.data?.message || error.message || "Could not search task documents.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <section className="space-y-4 rounded-lg border border-line bg-white p-3">
      <div>
        <h2 className="mb-2 text-xs font-bold">AI task insights</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-md bg-violet-fm px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            onClick={() => runInsight("Analysis")}
            disabled={Boolean(insightAction)}
          >
            {insightAction === "Analysis" ? "Analyzing..." : "Analyze task"}
          </button>
          <button
            type="button"
            className="rounded-md bg-navy px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            onClick={() => runInsight("Summary")}
            disabled={Boolean(insightAction)}
          >
            {insightAction === "Summary" ? "Summarising..." : "Summarise task"}
          </button>
        </div>
        {insight && (
          <div className="mt-3" aria-live="polite">
            <h3 className="mb-1 text-xs font-semibold">{insight.label}</h3>
            <p className="mb-0 text-xs leading-relaxed text-ash">{insight.text}</p>
          </div>
        )}
        {insightError && <p className="mb-0 mt-3 text-xs text-burgundy" role="alert">{insightError}</p>}
      </div>

      <div className="border-t border-paper pt-3">
        <h3 className="mb-2 text-xs font-bold">Ask your documents</h3>
        <form onSubmit={ask} className="flex gap-2">
          <input
            className="input min-w-0 px-2 py-2 text-xs"
            placeholder="Ask a question about this task..."
            aria-label="Ask your documents"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="btn-primary shrink-0 px-3 py-2 text-xs" disabled={asking || !q.trim()}>
            {asking ? "Asking..." : "Ask"}
          </button>
        </form>
        {askError && <p className="mb-0 mt-2 text-xs text-burgundy" role="alert">{askError}</p>}
        {answer && (
          <div className="mt-3 rounded-md border border-paper bg-paper p-3 text-xs" aria-live="polite">
            <p className="mb-0">{answer.answer}</p>
            {answer.sources && <p className="mb-0 mt-2 text-ash">Sources: {answer.sources}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../lib/Api.js";
import { AttachmentUploader, AiTaskInsightsPanel } from "../components/Detail.jsx";
import { Badge, EmptyState, statusColor, priorityColor } from "../components/Ui.jsx";

export default function TaskDetailPage() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState({ id: null, task: undefined, error: "" });

  useEffect(() => {
    let active = true;
    api.getTask(id)
      .then((result) => {
        if (active) setLoaded({ id, task: result, error: "" });
      })
      .catch((requestError) => {
        if (active) {
          setLoaded({
            id,
            task: null,
            error: requestError.response?.data?.message || requestError.message,
          });
        }
      });
    return () => { active = false; };
  }, [id]);

  const { task, error } = loaded.id === id
    ? loaded
    : { task: undefined, error: "" };

  if (task === undefined) return <div className="h-40 animate-pulse rounded-lg bg-paper" />;
  if (task === null) return <EmptyState title={error === "Task not found" ? error : "Could not load task"} hint={error} />;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold">{task.title}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge color={statusColor[task.status]}>{task.status}</Badge>
            <Badge color={priorityColor[task.priority]}>{task.priority}</Badge>
          </div>
        </div>

        <div className="min-h-32 rounded-md border border-line bg-white p-4 text-sm leading-relaxed text-ash">
          {task.description || "No description added."}
        </div>

        <AttachmentUploader
          taskId={id}
          attachments={task.attachments || []}
          onUploaded={(attachments) => {
            setLoaded((current) => current.id === id
              ? { ...current, task: { ...current.task, attachments } }
              : current);
          }}
        />
      </div>

      <aside className="space-y-4">
        <AiTaskInsightsPanel taskId={id} />
      </aside>
    </div>
  );
}
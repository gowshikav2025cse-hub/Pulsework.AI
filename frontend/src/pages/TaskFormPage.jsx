import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/Api.js";
import { TaskForm } from "../components/Tasks.jsx";
import { useToast } from "../components/Ui.jsx";
import { useAuth } from "../context/AuthProvider";
import { useSocket } from "../context/SocketProvider";

export default function TaskFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workspaceId = searchParams.get("workspaceId");
  const toast = useToast();
  const { user } = useAuth();
  const { addActivity } = useSocket();
  const [saving, setSaving] = useState(false);

  const save = async (task) => {
    setSaving(true);
    try {
      if (!workspaceId) {
        throw new Error("Select a workspace before creating a task");
      }
      await api.createWorkspaceTask(workspaceId, {
        ...task,
        owner: user?.name || user?.email,
      });
      addActivity(`You created “${task.title}”`);
      toast("Task saved");
      navigate("/tasks");
    } catch (error) {
      const message = error instanceof TypeError
        ? "Could not connect to the backend at http://localhost:3000."
        : `Could not save the task: ${error.message}`;
      toast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-line bg-white p-6">
      <h1 className="mb-5 text-base font-bold">New Task</h1>
      <TaskForm onSubmit={save} onCancel={() => navigate("/tasks")} saving={saving} />
    </div>
  );
}
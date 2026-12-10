import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/Api.js";
import { TaskFilters, TaskCard } from "../components/Tasks.jsx";
import { ActivityFeed } from "../components/Layout.jsx";
import { EmptyState, LoadingSkeleton } from "../components/Ui.jsx";
import { useAuth } from "../context/AuthProvider";
import { useSocket } from "../context/SocketProvider";

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [workspaces, setWorkspaces] = useState(null);
  const [workspaceError, setWorkspaceError] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [createError, setCreateError] = useState("");
  const [showCreateWorkspace, setShowCreateWorkspace] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(
    () => localStorage.getItem("pw_workspace_id") || ""
  );
  const { user } = useAuth();
  const { addActivity } = useSocket();

  useEffect(() => {
    let active = true;
    api.getWorkspaces()
      .then((result) => {
        if (!active) return;
        const storedWorkspaceId = localStorage.getItem("pw_workspace_id") || "";
        const stillAvailable = result.some((workspace) => workspace._id === storedWorkspaceId);
        const nextId = stillAvailable ? storedWorkspaceId : (result[0]?._id || "");
        setWorkspaces(result);
        setSelectedWorkspaceId(nextId);
        if (nextId) {
          localStorage.setItem("pw_workspace_id", nextId);
          addActivity("Workspace connected");
        } else {
          localStorage.removeItem("pw_workspace_id");
        }
      })
      .catch((requestError) => {
        if (active) setWorkspaceError(requestError.response?.data?.message || requestError.message);
      });
    return () => { active = false; };
  }, [addActivity]);

  useEffect(() => {
    if (!workspaces || !selectedWorkspaceId) return undefined;

    let active = true;
    api.getTasks(selectedWorkspaceId)
      .then((result) => {
        if (active) setTasks(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message);
      });
    return () => { active = false; };
  }, [selectedWorkspaceId, workspaces]);

  const createWorkspace = async (event) => {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name) {
      setCreateError("Enter a workspace name.");
      return;
    }

    setCreatingWorkspace(true);
    setCreateError("");
    try {
      const { workspace } = await api.createWorkspace(name);
      setTasks(null);
      setWorkspaces((current) => [...current, workspace]);
      setSelectedWorkspaceId(workspace._id);
      localStorage.setItem("pw_workspace_id", workspace._id);
      setWorkspaceName("");
      setShowCreateWorkspace(false);
      addActivity("Workspace connected");
    } catch (requestError) {
      setCreateError(requestError.response?.data?.message || requestError.message);
    } finally {
      setCreatingWorkspace(false);
    }
  };

  const shown = tasks?.filter((t) => filter === "All" || t.status === filter);
  const selectedWorkspace = workspaces?.find((workspace) => workspace._id === selectedWorkspaceId);
  const canCreateTasks = selectedWorkspace?.owner === user?.id;
  const workspaceForm = (
    <div className="w-full max-w-[335px] rounded-[4px] border border-[#dce2eb] bg-white px-3 py-[11px]">
      <h2 className="mb-1 text-[10px] font-semibold text-[#344258]">Create a workspace</h2>
      <p className="mb-[13px] text-[9px] text-[#7d899d]">Create a workspace before adding tasks.</p>
      <form onSubmit={createWorkspace}>
        <label htmlFor="workspace-name" className="mb-1 block text-[8px] font-medium text-[#44516a]">
          Workspace name
        </label>
        <div className="flex gap-[6px]">
          <input
            id="workspace-name"
            className="h-[24px] min-w-0 flex-1 rounded-[3px] border border-[#c7cfdd] px-2 text-[9px]"
            value={workspaceName}
            onChange={(event) => setWorkspaceName(event.target.value)}
            maxLength={100}
            required
          />
          <button
            type="submit"
            disabled={creatingWorkspace}
            className="h-[24px] rounded-[3px] bg-[#2f4d82] px-[10px] text-[8px] font-bold text-white disabled:opacity-60"
          >
            {creatingWorkspace ? "Creating..." : "Create workspace"}
          </button>
        </div>
        {createError && <p className="mt-2 text-[9px] text-burgundy" role="alert">{createError}</p>}
      </form>
    </div>
  );

  return (
    <div className="flex h-full min-h-[280px] flex-col xl:flex-row">
      <section className="min-w-0 flex-1 px-[13px] pt-[17px]">
        <div className="mb-[10px] flex items-start justify-between">
          <h1 className="text-[14px] font-bold text-[#263650]">Tasks</h1>
          <button
            type="button"
            disabled={!canCreateTasks}
            className="flex h-[24px] w-[92px] items-center justify-center rounded-[3px] bg-[#2f4d82] text-[8px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => navigate(`/tasks/new?workspaceId=${encodeURIComponent(selectedWorkspaceId)}`)}
          >
            + New Task
          </button>
        </div>
        <div id="workspaces">
          {workspaceError ? (
            <EmptyState title="Could not load workspaces" hint={workspaceError} />
          ) : !workspaces ? (
            <LoadingSkeleton />
          ) : workspaces.length === 0 ? (
            workspaceForm
          ) : (
            <>
              <div className="mb-[9px] flex h-[20px] items-center gap-1">
                <label htmlFor="workspace-select" className="text-[8px] font-normal text-[#7f91aa]">Workspace</label>
                <select
                  id="workspace-select"
                  aria-label="Workspace"
                  value={selectedWorkspaceId}
                  onChange={(event) => {
                    setTasks(null);
                    setError("");
                    setSelectedWorkspaceId(event.target.value);
                    localStorage.setItem("pw_workspace_id", event.target.value);
                  }}
                  className="h-[21px] w-[128px] rounded-[4px] border border-[#c7cfdd] bg-white px-2 text-[8px] text-[#2f3f58]"
                >
                  {workspaces.map((workspace) => (
                    <option key={workspace._id} value={workspace._id}>
                      {workspace.name} ({workspace.owner === user?.id ? "owner" : "member"})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateWorkspace((visible) => !visible);
                    setCreateError("");
                  }}
                  className="whitespace-nowrap text-[8px] font-semibold text-[#344a70] hover:underline"
                >
                  + New workspace
                </button>
              </div>
              {showCreateWorkspace && <div className="mb-[10px]">{workspaceForm}</div>}
              <TaskFilters value={filter} onChange={setFilter} />
              <div className="mt-[10px]">
                {error ? <EmptyState title="Could not load tasks" hint={error} /> : !shown ? <LoadingSkeleton /> : shown.length === 0 ? (
                  <p className="text-[9px] text-[#79869c]">No tasks found. Create a task to get started.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {shown.map((task) => <TaskCard key={task._id} task={task} />)}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
      <ActivityFeed />
    </div>
  );
}
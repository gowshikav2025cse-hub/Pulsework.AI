import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/Api.js";
import { ActivityFeed } from "../components/Layout.jsx";
import { EmptyState, LoadingSkeleton, useToast } from "../components/Ui.jsx";
import ConnectionManager from "../components/ConnectionManager.jsx";
import ConnectionState from "../components/ConnectionState.jsx";
import Events from "../components/Events.jsx";
import MyForm from "../components/MyForm.jsx";
import { useAuth } from "../context/AuthProvider";
import { useSocket } from "../context/SocketProvider";

function StatCard({ label, value }) {
  return (
    <div className="rounded-lg border border-line bg-white p-4">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-ash">{label}</p>
    </div>
  );
}

export function AnalyticsPage() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api.getTasks()
      .then((result) => {
        if (active) setTasks(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || requestError.message);
      });
    return () => { active = false; };
  }, []);
  const count = (s) => tasks.filter((t) => t.status === s).length;
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Analytics</h1>
      {error && <p className="mb-4 text-sm text-burgundy" role="alert">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="All tasks" value={tasks.length} />
        <StatCard label="To do" value={count("To do")} />
        <StatCard label="Doing" value={count("Doing")} />
        <StatCard label="Done" value={count("Done")} />
      </div>
    </>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Settings</h1>
      <p className="text-sm">Signed in as {user.email} ({user.role})</p>
      <section className="mt-6 max-w-2xl border-t border-line pt-4">
        <h2 className="mb-3 text-sm font-semibold">Realtime connection</h2>
        <ConnectionState />
        <ConnectionManager />
        <MyForm />
        <Events />
      </section>
    </>
  );
}

export function WorkspacesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const { addActivity } = useSocket();
  const [workspaces, setWorkspaces] = useState(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [loadingError, setLoadingError] = useState("");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    api.getWorkspaces()
      .then((result) => {
        if (active) setWorkspaces(result);
      })
      .catch((requestError) => {
        if (active) setLoadingError(requestError.response?.data?.message || requestError.message);
      });
    return () => { active = false; };
  }, []);

  const createWorkspace = async (event) => {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name) {
      setFormError("Enter a workspace name.");
      return;
    }

    setCreating(true);
    setFormError("");
    try {
      const { workspace } = await api.createWorkspace(name);
      localStorage.setItem("pw_workspace_id", workspace._id);
      addActivity("Workspace connected");
      toast("Workspace created");
      navigate("/tasks");
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || requestError.message);
    } finally {
      setCreating(false);
    }
  };

  const openWorkspace = (workspace) => {
    localStorage.setItem("pw_workspace_id", workspace._id);
    navigate("/tasks");
  };

  return (
    <div className="flex h-full min-h-[280px] flex-col xl:flex-row">
      <section className="min-w-0 flex-1 px-[13px] pt-[17px]">
        <h1 className="mb-4 text-[14px] font-bold text-[#263650]">Workspaces</h1>
        <div className="mb-5 max-w-[420px] rounded-md border border-[#dce2eb] bg-white p-4">
          <h2 className="mb-1 text-sm font-semibold">Create a workspace</h2>
          <p className="mb-4 text-xs text-ash">Create a workspace before adding tasks.</p>
          <form onSubmit={createWorkspace}>
            <label htmlFor="workspace-name" className="mb-1 block text-xs font-medium text-[#44516a]">
              Workspace name
            </label>
            <div className="flex gap-2">
              <input
                id="workspace-name"
                className="input"
                value={workspaceName}
                onChange={(event) => setWorkspaceName(event.target.value)}
                maxLength={100}
                required
              />
              <button type="submit" className="btn-primary whitespace-nowrap" disabled={creating}>
                {creating ? "Creating..." : "Create workspace"}
              </button>
            </div>
            {formError && <p className="mt-2 text-xs text-burgundy" role="alert">{formError}</p>}
          </form>
        </div>

        <h2 className="mb-3 text-xs font-semibold text-[#44516a]">Your workspaces</h2>
        {loadingError ? (
          <EmptyState title="Could not load workspaces" hint={loadingError} />
        ) : !workspaces ? (
          <LoadingSkeleton count={2} />
        ) : workspaces.length === 0 ? (
          <p className="text-xs text-ash">You haven’t created or joined any workspaces yet.</p>
        ) : (
          <div className="grid max-w-[620px] gap-3 sm:grid-cols-2">
            {workspaces.map((workspace) => {
              const isOwner = workspace.owner === user?.id;
              return (
                <article key={workspace._id} className="rounded-md border border-[#dce2eb] bg-white p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold">{workspace.name}</h3>
                    <span className="rounded-full bg-paper px-2 py-1 text-[10px] text-ash">
                      {isOwner ? "Owner" : "Member"}
                    </span>
                  </div>
                  <button type="button" className="btn-primary" onClick={() => openWorkspace(workspace)}>
                    Open workspace
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <ActivityFeed />
    </div>
  );
}

function Table({ head, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-xs"><tr>{head.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-paper">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function MembersPage() {
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Members</h1>
      <Table head={["Name", "Email", "Role"]} rows={[["Admin", "admin@college.edu", "admin"]]} />
    </>
  );
}

export function AuditLogsPage() {
  return (
    <>
      <h1 className="mb-4 text-lg font-bold">Audit logs</h1>
      <Table head={["When", "Who", "Action"]} rows={[["Today", "admin", "Logged in"]]} />
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto mt-24 max-w-md">
      <EmptyState title="Page not found" hint="The link may be old or mistyped." action={<Link to="/tasks" className="btn-primary">Back to tasks</Link>} />
    </div>
  );
}
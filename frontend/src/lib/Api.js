import apiClient from "../api.js";

export const api = {
  async getWorkspaces() {
    const { data } = await apiClient.get("/workspaces");
    return data;
  },
  async createWorkspace(name) {
    const { data } = await apiClient.post("/workspaces", { name });
    return data;
  },
  async getTasks(workspaceId) {
    const { data } = await apiClient.get("/tasks", {
      params: workspaceId ? { workspaceId } : undefined,
    });
    return data;
  },
  async getTask(id) {
    const { data } = await apiClient.get(`/tasks/${encodeURIComponent(id)}`);
    return data;
  },
  async createTask(task) {
    const { data } = await apiClient.post("/tasks", task);
    return data;
  },
  async createWorkspaceTask(workspaceId, task) {
    const { data } = await apiClient.post(
      `/tasks/workspace/${encodeURIComponent(workspaceId)}`,
      task
    );
    return data;
  },
  async updateTask(id, changes) {
    const { data } = await apiClient.put(`/tasks/${encodeURIComponent(id)}`, changes);
    return data;
  },
  async deleteTask(id) {
    const { data } = await apiClient.delete(`/tasks/${encodeURIComponent(id)}`);
    return data;
  },
  async uploadTaskAttachments(id, files) {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const { data } = await apiClient.post(
      `/tasks/${encodeURIComponent(id)}/attachments`,
      formData
    );
    return data;
  },
  async summarise(taskId) {
    const { data } = await apiClient.post("/ai/summary", { taskId });
    return data;
  },
  async askDocuments(taskId, question) {
    const { data } = await apiClient.post("/ai/ask", { taskId, question });
    return data;
  },
};
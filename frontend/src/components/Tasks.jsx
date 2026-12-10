
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Badge,
  FormField,
  statusColor,
  priorityColor,
  formatDate
} from "./Ui.jsx";

export function TaskFilters({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1">
      {["All", "To do", "Doing", "Done"].map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          className={`h-[24px] rounded-full border px-3 text-[10px] ${
            value === f
              ? "border-[#7e9ac1] bg-[#edf3ff] font-semibold text-[#2f4d82]"
              : "border-[#b9c3d3] bg-white text-[#344258]"
          }`}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

export function TaskCard({ task }) {
  return (
    <Link
      to={`/tasks/${task._id}`}
      className="block rounded-lg border border-line bg-white p-3 hover:border-navy"
    >
      <h3 className="text-sm font-bold">{task.title}</h3>

      <div className="mt-2 flex gap-2">
        <Badge color={statusColor[task.status]}>
          {task.status}
        </Badge>

        <Badge color={priorityColor[task.priority]}>
          {task.priority}
        </Badge>
      </div>

      <p className="mt-3 text-xs text-ash">
        Due {formatDate(task.dueDate)}
      </p>
    </Link>
  );
}

export function TaskForm({ onCancel, saving, onSubmit }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    status: "To do",
    priority: "Medium",
    dueDate: ""
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");

  const set = (key) => (e) => {
    setForm((previous) => ({
      ...previous,
      [key]: e.target.value
    }));
  };

  const submit = async (e) => {
    e.preventDefault();

    const title = form.title.trim();

    if (title.length < 3 || title.length > 120) {
      setErrors({
        title: "Title must be 3-120 characters"
      });
      return;
    }

    setErrors({});
    setApiError("");

    try {
      await onSubmit({
        ...form,
        title
      });
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
        "Unable to save task. Please try again."
      );
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <FormField label="Title" htmlFor="title" error={errors.title}>
        <input
          id="title"
          className={`input ${errors.title ? "input-error" : ""}`}
          value={form.title}
          onChange={set("title")}
          placeholder="Task title"
        />
      </FormField>

      <FormField label="Description" htmlFor="desc">
        <textarea
          id="desc"
          rows={3}
          className="input"
          value={form.description}
          onChange={set("description")}
        />
      </FormField>

      <div className="grid gap-3 sm:grid-cols-3">
        <FormField label="Status" htmlFor="status">
          <select
            id="status"
            className="input"
            value={form.status}
            onChange={set("status")}
          >
            <option>To do</option>
            <option>Doing</option>
            <option>Done</option>
          </select>
        </FormField>

        <FormField label="Priority" htmlFor="priority">
          <select
            id="priority"
            className="input"
            value={form.priority}
            onChange={set("priority")}
          >
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </FormField>

        <FormField label="Due date" htmlFor="due">
          <input
            id="due"
            type="date"
            className="input"
            value={form.dueDate}
            onChange={set("dueDate")}
          />
        </FormField>
      </div>

      {apiError && (
        <p className="mt-3 text-sm text-red-600">
          {apiError}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          className="btn-ghost"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="btn-primary"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save task"}
        </button>
      </div>
    </form>
  );
}

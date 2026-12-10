import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { FormField } from "../components/Ui.jsx";
import { AuthCard } from "./AuthPages";

function strength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

function PasswordStrength({ value }) {
  const score = strength(value);
  const colors = ["bg-line", "bg-burgundy", "bg-gold", "bg-moss"];

  return (
    <div className="mt-1 flex gap-1" aria-label={`Password strength ${score} of 3`}>
      {[1, 2, 3].map((segment) => (
        <span key={segment} className={`h-1 flex-1 rounded ${segment <= score ? colors[score] : "bg-paper"}`} />
      ))}
    </div>
  );
}

export default function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      await register(form.email, form.password, form.name);
      navigate("/tasks");
    } catch (submitError) {
      setError(submitError.message);
    }
  };

  return (
    <AuthCard title="Create a workspace">
      <form onSubmit={submit}>
        <FormField label="Full name" htmlFor="rname">
          <input id="rname" type="text" className="input" placeholder="Your name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
        </FormField>
        <FormField label="Email" htmlFor="remail">
          <input id="remail" type="email" className="input" placeholder="name@college.edu" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
        </FormField>
        <FormField label="Password" htmlFor="rpw">
          <input id="rpw" type="password" className="input" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={8} />
          <PasswordStrength value={form.password} />
        </FormField>
        <FormField label="Confirm password" htmlFor="rcpw" error={error}>
          <input id="rcpw" type="password" className="input" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required />
        </FormField>
        <button className="btn-primary w-full" type="submit">Create workspace</button>
      </form>
      <p className="mt-4 text-center text-xs">
        Have an account? <Link to="/login" className="text-slate-blue underline">Log in</Link>
      </p>
    </AuthCard>
  );
}
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { FormField } from "../components/Ui.jsx";

export function AuthCard({ title, children }) {
  return (
    <div className="w-full max-w-sm rounded-xl border border-line bg-white p-8">
      <h1 className="mb-6 text-center text-xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try { await login(f.email, f.password); navigate("/tasks"); }
    catch (err) { setError(err.message); }
  };

  return (
    <AuthCard title="PulseWorks AI">
      <form onSubmit={submit}>
        <FormField label="Email" htmlFor="email">
          <input id="email" type="email" className="input" placeholder="name@college.edu" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </FormField>
        <FormField label="Password" htmlFor="pw" error={error}>
          <input id="pw" type="password" className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </FormField>
        <button className="btn-primary w-full">Log in</button>
      </form>
      <p className="mt-4 text-center text-xs">
        New here? <Link to="/signup" className="text-slate-blue underline">Create a workspace</Link>
      </p>
    </AuthCard>
  );
}

export { default as RegisterPage } from "./SignupPage";
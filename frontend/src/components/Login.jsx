
import { useState } from "react";

const Login = ({ onLogin }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter email and password");
            return;
        }

        try {
            setLoading(true);

            await onLogin(email.trim(), password);

        } catch (err) {
            setError(err.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="login-wrap">
            <form
                className="panel login-panel"
                onSubmit={handleSubmit}
            >
                <p className="eyebrow">WELCOME BACK</p>

                <h1>Log in</h1>

                <p className="muted">
                    Enter your registered email and password.
                </p>

                <label>
                    Email

                    <input
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) =>
                            setEmail(event.target.value)
                        }
                        placeholder="you@example.com"
                    />
                </label>

                <label>
                    Password

                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) =>
                            setPassword(event.target.value)
                        }
                        placeholder="Enter your password"
                    />
                </label>

                {error && (
                    <p style={{ color: "red", fontSize: "14px" }}>
                        {error}
                    </p>
                )}

                <button
                    className="button button-primary full-width"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Logging in..." : "Login"}
                </button>
            </form>
        </section>
    );
};

export default Login;

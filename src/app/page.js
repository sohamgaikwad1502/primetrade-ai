"use client";

import { useEffect, useMemo, useState } from "react";

const apiBase = "/api/v1";

export default function Home() {
  const [mode, setMode] = useState("login");
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    adminCode: "",
  });
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState({ title: "", detail: "" });
  const [editId, setEditId] = useState("");
  const [editForm, setEditForm] = useState({ title: "", detail: "" });
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const t = localStorage.getItem("pt_token");
    const u = localStorage.getItem("pt_user");
    if (t) setToken(t);
    if (u) {
      try {
        setUser(JSON.parse(u));
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    if (token) loadTasks();
  }, [token]);

  const canLogin = Boolean(loginForm.email.trim() && loginForm.password);
  const canRegister = Boolean(
    authForm.name.trim() && authForm.email.trim() && authForm.password
  );
  const canCreate = Boolean(taskForm.title.trim());
  const canSave = Boolean(editForm.title.trim());

  const visibleTasks = useMemo(() => {
    if (filter === "open") return tasks.filter((t) => !t.done);
    if (filter === "done") return tasks.filter((t) => t.done);
    return tasks;
  }, [tasks, filter]);

  const apiFetch = async (path, opts = {}) => {
    const res = await fetch(`${apiBase}${path}`, {
      ...opts,
      headers: {
        "Content-Type": "application/json",
        ...(opts.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  };

  const clearSession = () => {
    setToken("");
    setUser(null);
    setTasks([]);
    localStorage.removeItem("pt_token");
    localStorage.removeItem("pt_user");
  };

  const handleLogout = () => {
    clearSession();
    setMode("login");
    setError("");
    setNotice("Logged out");
  };

  const loadTasks = async () => {
    setBusy(true);
    try {
      const data = await apiFetch("/tasks");
      setTasks(data.items || []);
      setError("");
    } catch (err) {
      setError(err.message);
      if (err.message === "Unauthorized") clearSession();
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        name: authForm.name.trim(),
        email: authForm.email.trim(),
        password: authForm.password,
        adminCode: authForm.adminCode.trim() || undefined,
      };
      const data = await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("pt_token", data.token);
      localStorage.setItem("pt_user", JSON.stringify(data.user));
      setNotice("Account created and logged in");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        email: loginForm.email.trim(),
        password: loginForm.password,
      };
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem("pt_token", data.token);
      localStorage.setItem("pt_user", JSON.stringify(data.user));
      setNotice("Welcome back");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      setError("Title is required");
      return;
    }
    setBusy(true);
    setError("");

    try {
      const payload = {
        title: taskForm.title.trim(),
        detail: taskForm.detail.trim() || undefined,
      };
      await apiFetch("/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setTaskForm({ title: "", detail: "" });
      loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (task) => {
    setEditId(task._id);
    setEditForm({ title: task.title || "", detail: task.detail || "" });
  };

  const cancelEdit = () => {
    setEditId("");
    setEditForm({ title: "", detail: "" });
  };

  const saveEdit = async (id) => {
    if (!editForm.title.trim()) {
      setError("Title is required");
      return;
    }
    setBusy(true);
    setError("");

    try {
      const payload = {
        title: editForm.title.trim(),
        detail: editForm.detail.trim() || undefined,
      };
      await apiFetch(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      cancelEdit();
      loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleDone = async (task) => {
    setBusy(true);
    setError("");

    try {
      await apiFetch(`/tasks/${task._id}`, {
        method: "PATCH",
        body: JSON.stringify({ done: !task.done }),
      });
      loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const removeTask = async (id) => {
    setBusy(true);
    setError("");

    try {
      await apiFetch(`/tasks/${id}`, { method: "DELETE" });
      loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e8eefc,_#f6f4f0_55%,_#f6f4f0)] text-zinc-900">
        <div className="mx-auto max-w-4xl px-6 py-12">
          <div className="mb-10">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
              PrimeTrade Assessment
            </p>
            <h1 className="mt-2 text-3xl font-semibold">
              Auth + Tasks API Demo
            </h1>
          </div>

          <div className="rounded-2xl bg-white/80 p-6 shadow-sm ring-1 ring-black/5">
            <div className="flex gap-2">
              <button
                onClick={() => setMode("login")}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm ${
                  mode === "login"
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                Login
              </button>
              <button
                onClick={() => setMode("register")}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm ${
                  mode === "register"
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                Register
              </button>
            </div>

            <div className="mt-6">
              {mode === "login" ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                    placeholder="Email"
                    type="email"
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, email: e.target.value })
                    }
                  />
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                    placeholder="Password"
                    type="password"
                    autoComplete="current-password"
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, password: e.target.value })
                    }
                  />
                  <button
                    disabled={busy || !canLogin}
                    className="w-full cursor-pointer rounded-lg bg-zinc-900 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? "Working..." : "Login"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                    placeholder="Name"
                    autoComplete="name"
                    value={authForm.name}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, name: e.target.value })
                    }
                  />
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                    placeholder="Email"
                    type="email"
                    autoComplete="email"
                    value={authForm.email}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, email: e.target.value })
                    }
                  />
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                    placeholder="Password"
                    type="password"
                    autoComplete="new-password"
                    value={authForm.password}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, password: e.target.value })
                    }
                  />
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                    placeholder="Admin code (optional)"
                    autoComplete="off"
                    value={authForm.adminCode}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, adminCode: e.target.value })
                    }
                  />
                  <button
                    disabled={busy || !canRegister}
                    className="w-full cursor-pointer rounded-lg bg-zinc-900 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? "Working..." : "Create account"}
                  </button>
                </form>
              )}
            </div>

            {(error || notice) && (
              <div
                className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                  error
                    ? "bg-rose-50 text-rose-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {error || notice}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#e8eefc,_#f6f4f0_55%,_#f6f4f0)] text-zinc-900">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-black/5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
              PrimeTrade
            </p>
            <p className="mt-1 text-sm text-zinc-700">
              {user.name} · {user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-700">
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              className="cursor-pointer rounded-full bg-zinc-900 px-4 py-2 text-xs text-white"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
              Dashboard
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Tasks</h1>
            <p className="mt-1 text-sm text-zinc-600">
              {user.name} ({user.role})
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { key: "all", label: "All" },
              { key: "open", label: "Open" },
              { key: "done", label: "Done" },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs ${
                  filter === f.key
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-[1.1fr_1.4fr]">
          <div className="rounded-2xl bg-white/80 p-5 shadow-sm ring-1 ring-black/5">
            <h2 className="text-lg font-medium">New task</h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <input
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                placeholder="Task title"
                value={taskForm.title}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, title: e.target.value })
                }
              />
              <textarea
                rows={3}
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                placeholder="Short detail"
                value={taskForm.detail}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, detail: e.target.value })
                }
              />
              <button
                disabled={busy || !canCreate}
                className="w-full cursor-pointer rounded-lg bg-zinc-900 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Saving..." : "Add task"}
              </button>
            </form>

            {(error || notice) && (
              <div
                className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                  error
                    ? "bg-rose-50 text-rose-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {error || notice}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white/80 p-5 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Your list</h2>
              <span className="text-xs text-zinc-500">
                {visibleTasks.length} items
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {busy && visibleTasks.length === 0 && (
                <div className="rounded-lg border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500">
                  Loading tasks...
                </div>
              )}

              {!busy && visibleTasks.length === 0 && (
                <div className="rounded-lg border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500">
                  No tasks here. Try another filter or add one.
                </div>
              )}

              {visibleTasks.map((task) => (
                <div
                  key={task._id}
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-3"
                >
                  {editId === task._id ? (
                    <div className="space-y-2">
                      <input
                        className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                        value={editForm.title}
                        onChange={(e) =>
                          setEditForm({ ...editForm, title: e.target.value })
                        }
                      />
                      <textarea
                        rows={2}
                        className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200"
                        value={editForm.detail}
                        onChange={(e) =>
                          setEditForm({ ...editForm, detail: e.target.value })
                        }
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveEdit(task._id)}
                          disabled={busy || !canSave}
                          className="cursor-pointer rounded-lg bg-zinc-900 px-3 py-1.5 text-xs text-white disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelEdit}
                          disabled={busy}
                          className="cursor-pointer rounded-lg bg-zinc-100 px-3 py-1.5 text-xs text-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => toggleDone(task)}
                        disabled={busy}
                        className={`mt-1 h-4 w-4 rounded border cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                          task.done
                            ? "border-zinc-900 bg-zinc-900"
                            : "border-zinc-300"
                        }`}
                        aria-label="Toggle done"
                      />
                      <div className="flex-1">
                        <div
                          className={`text-sm font-medium ${
                            task.done ? "line-through text-zinc-500" : ""
                          }`}
                        >
                          {task.title}
                        </div>
                        {task.detail && (
                          <div className="mt-1 text-xs text-zinc-500">
                            {task.detail}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => startEdit(task)}
                          disabled={busy}
                          className="cursor-pointer rounded-lg bg-zinc-100 px-3 py-1.5 text-xs text-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => removeTask(task._id)}
                          disabled={busy}
                          className="cursor-pointer rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

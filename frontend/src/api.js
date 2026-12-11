const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`Erro ${res.status}`);
  return res.status === 204 ? null : res.json();
}

export const api = {
  list: () => request("/api/tasks"),
  create: (title) => request("/api/tasks", { method: "POST", body: JSON.stringify({ title }) }),
  toggle: (id, done) => request(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify({ done }) }),
  remove: (id) => request(`/api/tasks/${id}`, { method: "DELETE" }),
};

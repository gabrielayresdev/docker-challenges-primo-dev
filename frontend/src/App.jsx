import { useEffect, useState } from "react";
import { api } from "./api.js";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState(null);

  async function load() {
    try {
      setTasks(await api.list());
      setError(null);
    } catch {
      setError("Não foi possível conectar à API.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await api.create(title);
    setTitle("");
    load();
  }

  return (
    <main>
      <h1>Tasks</h1>
      <p className="subtitle">React + Node + Prisma + Postgres</p>

      <form onSubmit={handleSubmit}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nova tarefa..."
        />
        <button type="submit">Adicionar</button>
      </form>

      {error && <p className="error">{error}</p>}

      <ul>
        {tasks.map((task) => (
          <li key={task.id}>
            <label className={task.done ? "done" : ""}>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => api.toggle(task.id, !task.done).then(load)}
              />
              {task.title}
            </label>
            <button className="remove" onClick={() => api.remove(task.id).then(load)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      {!error && tasks.length === 0 && <p className="empty">Nenhuma tarefa ainda.</p>}
    </main>
  );
}

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { api, type Board, type Task } from "./api";

function matchingIds(board: Board, query: string): Set<number> {
  const q = query.trim().toLowerCase();
  return new Set(board.columns.flatMap((c) => c.tasks).filter((t) => t.title.toLowerCase().includes(q)).map((t) => t.id));
}

export default function App() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState<Set<number>>(new Set());
  const [title, setTitle] = useState("");
  const [columnId, setColumnId] = useState<number | null>(null);

  async function reload() {
    setBoard(await api.board());
  }

  useEffect(() => {
    reload().catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (board) setVisible(matchingIds(board, query));
  }, [board]);

  function onSearch(e: ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value);
    if (board) setVisible(matchingIds(board, query));
  }

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    const target = columnId ?? board?.columns[0]?.id;
    if (target === undefined) return;
    try {
      await api.createTask(title, target);
      setTitle("");
      setError("");
      await reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function onMove(task: Task, to: number) {
    if (!board) return;
    // Show the move at once; the server confirms it in the background.
    setBoard({
      columns: board.columns.map((c) => ({
        ...c,
        tasks: c.id === to ? [...c.tasks.filter((t) => t.id !== task.id), { ...task, column_id: to }] : c.tasks.filter((t) => t.id !== task.id),
      })),
    });
    try {
      await api.moveTask(task.id, to);
      setError("");
    } catch {
      setError("Could not move the task.");
    }
  }

  async function onDelete(task: Task) {
    try {
      await api.deleteTask(task.id);
      await reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  if (!board) return <main className="app">{error ? <p role="alert">{error}</p> : <p>Loading…</p>}</main>;

  return (
    <main className="app">
      <header className="top">
        <h1>Taskboard</h1>
        <label className="search">
          Search
          <input type="search" value={query} onChange={onSearch} />
        </label>
      </header>

      <form className="add" onSubmit={onAdd}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>
        <label>
          Column
          <select value={columnId ?? board.columns[0]?.id} onChange={(e) => setColumnId(Number(e.target.value))}>
            {board.columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Add task</button>
      </form>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <div className="columns">
        {board.columns.map((column) => (
          <section key={column.id} className="column" aria-labelledby={`col-${column.id}`}>
            <h2 id={`col-${column.id}`}>
              {column.name} <span className="count">{column.tasks.length}</span>
            </h2>
            <ul>
              {column.tasks
                .filter((t) => visible.has(t.id))
                .map((task) => (
                  <li key={task.id} className="card">
                    <span className="title">{task.title}</span>
                    <select aria-label="Move to" value="" onChange={(e) => onMove(task, Number(e.target.value))}>
                      <option value="" disabled>
                        Move to…
                      </option>
                      {board.columns
                        .filter((c) => c.id !== column.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                    <button type="button" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task)}>
                      ×
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

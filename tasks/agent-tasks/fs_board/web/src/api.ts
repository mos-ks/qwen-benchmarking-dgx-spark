export type Task = { id: number; column_id: number; title: string; position: number };
export type Column = { id: number; name: string; tasks: Task[] };
export type Board = { columns: Column[] };

// Every API error is { error: { code, message } }; surface the server's message to the UI.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.code ?? "unknown", data?.error?.message ?? `HTTP ${res.status}`);
  }
  return data as T;
}

export const api = {
  board: () => request<Board>("GET", "/api/board"),
  createTask: (title: string, columnId: number) => request<Task>("POST", "/api/tasks", { title, column_id: columnId }),
  moveTask: (taskId: number, columnId: number) => request<Task>("PATCH", `/api/tasks/${taskId}`, { column_id: columnId }),
  deleteTask: (taskId: number) => request<void>("DELETE", `/api/tasks/${taskId}`),
};

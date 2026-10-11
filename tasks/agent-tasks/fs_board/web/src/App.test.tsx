import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "./App";

const board = {
  columns: [
    { id: 1, name: "To do", tasks: [{ id: 1, column_id: 1, title: "Buy milk", position: 1 }] },
    { id: 2, name: "Doing", tasks: [] },
    { id: 3, name: "Done", tasks: [] },
  ],
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") return new Response(JSON.stringify({ id: 2, column_id: 1, title: "Call Ann", position: 2 }), { status: 201 });
      return new Response(JSON.stringify(board), { status: 200 });
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("shows the columns and their tasks", async () => {
  render(<App />);
  const todo = await screen.findByRole("region", { name: /To do/ });
  expect(within(todo).getByText("Buy milk")).toBeTruthy();
});

test("adding a task posts it to the chosen column", async () => {
  render(<App />);
  await screen.findByText("Buy milk");
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Call Ann" } });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  await waitFor(() =>
    expect(fetch).toHaveBeenCalledWith("/api/tasks", expect.objectContaining({ method: "POST", body: JSON.stringify({ title: "Call Ann", column_id: 1 }) })),
  );
});

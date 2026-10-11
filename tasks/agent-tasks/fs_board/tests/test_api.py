def test_new_board_has_three_empty_columns(client):
    board = client.get("/api/board").json()
    assert [c["name"] for c in board["columns"]] == ["To do", "Doing", "Done"]
    assert all(c["tasks"] == [] for c in board["columns"])


def test_create_task_appends_to_column(client, columns):
    first = client.post("/api/tasks", json={"title": "Buy milk", "column_id": columns["To do"]})
    second = client.post("/api/tasks", json={"title": "Call Ann", "column_id": columns["To do"]})
    assert first.status_code == second.status_code == 201
    titles = [t["title"] for t in client.get("/api/board").json()["columns"][0]["tasks"]]
    assert titles == ["Buy milk", "Call Ann"]


def test_move_task_to_another_column(client, columns):
    task = client.post("/api/tasks", json={"title": "Write report", "column_id": columns["To do"]}).json()
    moved = client.patch(f"/api/tasks/{task['id']}", json={"column_id": columns["Doing"]})
    assert moved.status_code == 200
    assert moved.json()["column_id"] == columns["Doing"]


def test_validation_errors_use_the_envelope(client, columns):
    for body in ({"title": "", "column_id": columns["To do"]}, {"title": "x"}, {"title": "x", "column_id": 999}):
        r = client.post("/api/tasks", json=body)
        assert r.status_code == 400
        assert r.json()["error"]["code"] == "validation"


def test_delete_task(client, columns):
    task = client.post("/api/tasks", json={"title": "Old", "column_id": columns["Done"]}).json()
    assert client.delete(f"/api/tasks/{task['id']}").status_code == 204
    assert client.delete(f"/api/tasks/{task['id']}").status_code == 404

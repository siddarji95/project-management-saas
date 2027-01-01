import { getDraggedTaskId, isTaskDrag, startTaskDrag } from "./task-drag";

function createTransfer() {
  const values = new Map<string, string>();
  const types: string[] = [];
  const transfer: Pick<DataTransfer, "effectAllowed" | "types" | "setData" | "getData"> = {
    effectAllowed: "all",
    types,
    setData(type, value) {
      if (!values.has(type)) types.push(type);
      values.set(type, value);
    },
    getData(type) {
      return values.get(type) ?? "";
    },
  };
  return transfer;
}

describe("task drag data", () => {
  it("transfers the task ID with a dedicated data type", () => {
    const transfer = createTransfer();
    startTaskDrag(transfer, "task-123");

    expect(transfer.effectAllowed).toBe("move");
    expect(transfer.types).toEqual(["application/x-project-task-id"]);
    expect(getDraggedTaskId(transfer, new Set(["task-123"]))).toBe("task-123");
  });

  it("rejects plain text and task IDs not on the board", () => {
    const transfer = createTransfer();
    transfer.setData("text/plain", "task-123");
    expect(isTaskDrag(transfer)).toBe(false);
    expect(getDraggedTaskId(transfer, new Set(["task-123"]))).toBeNull();

    startTaskDrag(transfer, "other-task");
    expect(getDraggedTaskId(transfer, new Set(["task-123"]))).toBeNull();
  });
});

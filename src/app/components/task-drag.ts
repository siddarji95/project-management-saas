const taskIdType = "application/x-project-task-id";

export function startTaskDrag(dataTransfer: Pick<DataTransfer, "setData" | "effectAllowed">, taskId: string) {
  dataTransfer.effectAllowed = "move";
  dataTransfer.setData(taskIdType, taskId);
}

export function isTaskDrag(dataTransfer: Pick<DataTransfer, "types">) {
  return dataTransfer.types.includes(taskIdType);
}

export function getDraggedTaskId(
  dataTransfer: Pick<DataTransfer, "getData" | "types">,
  validTaskIds: ReadonlySet<string>,
) {
  if (!isTaskDrag(dataTransfer)) return null;
  const taskId = dataTransfer.getData(taskIdType);
  return validTaskIds.has(taskId) ? taskId : null;
}

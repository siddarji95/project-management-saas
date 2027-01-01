export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type Priority = "LOW" | "MEDIUM" | "HIGH";

export type BoardTask = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee: { name: string | null; email: string | null } | null;
};

/** Checks whether a submitted value is a supported task status. */
export function isTaskStatus(value: string): value is TaskStatus {
  return value === "TODO" || value === "IN_PROGRESS" || value === "DONE";
}

/** Checks whether a submitted value is a supported task priority. */
export function isPriority(value: string): value is Priority {
  return value === "LOW" || value === "MEDIUM" || value === "HIGH";
}

import type { TaskStatus } from "@/lib/task-types";

export const columns: { id: TaskStatus; label: string; className: string }[] = [
  { id: "TODO", label: "To do", className: "todo" },
  { id: "IN_PROGRESS", label: "In progress", className: "progress" },
  { id: "DONE", label: "Done", className: "done" },
];

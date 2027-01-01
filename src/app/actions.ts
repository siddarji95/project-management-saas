"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/auth";
import { getDb } from "@/lib/db";
import { isPriority, isTaskStatus } from "@/lib/task-types";

/**
 * Gets the database ID of the signed-in user.
 * @returns The authenticated user's ID.
 * @throws If the request has no authenticated user.
 */
async function currentUserId() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Please sign in first.");
  return session.user.id;
}

/**
 * Trims a form value if it is a string within the allowed length.
 * @param value - The submitted form value.
 * @param maxLength - Maximum length after trimming.
 * @returns The trimmed string, including an empty string, or null if invalid.
 */
function text(value: FormDataEntryValue | null, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= maxLength ? trimmed : null;
}

/**
 * Builds a home page URL with optional workspace, project, and error parameters.
 * @param workspaceId - Workspace to select.
 * @param projectId - Project to select.
 * @param error - Error message to display.
 * @returns The relative page URL.
 */
function pageUrl(workspaceId?: string, projectId?: string, error?: string) {
  const params = new URLSearchParams();
  if (workspaceId) params.set("workspace", workspaceId);
  if (projectId) params.set("project", projectId);
  if (error) params.set("error", error);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/** Starts GitHub sign-in and redirects back to the home page. */
export async function signInWithGitHub() {
  await signIn("github", { redirectTo: "/" });
}

/** Signs the current user out and redirects to the home page. */
export async function signOutUser() {
  await signOut({ redirectTo: "/" });
}

/**
 * Creates a workspace owned by the signed-in user and redirects to it.
 * @param formData - Form containing the workspace name.
 * @throws If the user is not authenticated or the database operation fails.
 */
export async function createWorkspace(formData: FormData) {
  const userId = await currentUserId();
  const name = text(formData.get("name"), 80);
  if (!name) redirect(pageUrl(undefined, undefined, "Workspace name must be between 1 and 80 characters."));

  const workspace = await getDb().workspace.create({
    data: {
      name,
      memberships: { create: { role: "OWNER", user: { connect: { id: userId } } } },
    },
    select: { id: true },
  });
  redirect(pageUrl(workspace.id));
}

/**
 * Creates a project in a workspace the signed-in user belongs to.
 * Invalid project fields redirect back with an error message.
 * @param formData - Form containing the workspace ID, name, and description.
 * @throws If the workspace is missing or the user cannot access it.
 */
export async function createProject(formData: FormData) {
  const userId = await currentUserId();
  const workspaceId = text(formData.get("workspaceId"), 100);
  const name = text(formData.get("name"), 80);
  const description = text(formData.get("description"), 300);
  if (!workspaceId) throw new Error("Workspace is required.");
  if (!name || description === null) {
    redirect(pageUrl(workspaceId, undefined, "Enter a project name (up to 80 characters) and description (up to 300)."));
  }
  let project: { id: string };
  try {
    project = await getDb().project.create({
      data: {
        name,
        description,
        workspace: { connect: { id: workspaceId, memberships: { some: { userId } } } },
      },
      select: { id: true },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new Error("You do not have access to this workspace.");
    }
    throw error;
  }
  redirect(pageUrl(workspaceId, project.id));
}

/**
 * Creates a task in an accessible project, optionally assigning a workspace member.
 * Returns a validation message for invalid task fields.
 * @param formData - Form containing the workspace, project, and task fields.
 * @returns An object containing a validation error, or null when the task was created.
 * @throws If the project is missing or inaccessible, or the assignee is not a member.
 */
export async function createTask(formData: FormData) {
  const userId = await currentUserId();
  const workspaceId = text(formData.get("workspaceId"), 100);
  const projectId = text(formData.get("projectId"), 100);
  const title = text(formData.get("title"), 120);
  const description = text(formData.get("description"), 500);
  const priority = text(formData.get("priority"), 20);
  const assigneeId = text(formData.get("assigneeId"), 100);
  if (!workspaceId || !projectId) throw new Error("Project is required.");
  if (!title || description === null || !priority || !isPriority(priority) || assigneeId === null) {
    return { error: "Enter a valid task title, description, priority, and assignee." };
  }

  try {
    await getDb().task.create({
      data: {
        title,
        description,
        priority,
        project: {
          connect: {
            id: projectId,
            workspaceId,
            workspace: { memberships: { some: { userId } } },
          },
        },
        ...(assigneeId && {
          assignee: { connect: { id: assigneeId, memberships: { some: { workspaceId } } } },
        }),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new Error("Project access denied or assignee is not a workspace member.");
    }
    throw error;
  }
  revalidatePath("/");
  return { error: null };
}

/**
 * Updates a task's status when the signed-in user belongs to its workspace.
 * @param formData - Form containing the task ID and destination status.
 * @throws If the input is invalid, the task is missing, or access is denied.
 */
export async function updateTaskStatus(formData: FormData) {
  const userId = await currentUserId();
  const taskId = text(formData.get("taskId"), 100);
  const status = text(formData.get("status"), 20);
  if (!taskId || !status || !isTaskStatus(status)) {
    throw new Error("Invalid task or status.");
  }

  const result = await getDb().task.updateMany({
    where: { id: taskId, project: { workspace: { memberships: { some: { userId } } } } },
    data: { status },
  });
  if (result.count !== 1) throw new Error("Task not found or access denied.");
  revalidatePath("/");
}

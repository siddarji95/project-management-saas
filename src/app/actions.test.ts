import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

jest.mock("@/auth", () => ({ auth: () => mocks.auth(), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/lib/db", () => ({
  getDb: () => ({
    task: { create: mocks.createTask, updateMany: mocks.updateTask, findMany: mocks.findTasks },
    workspace: { findMany: mocks.findWorkspaces },
    membership: { findMany: mocks.findMembers },
  }),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn(() => { throw new Error("redirect"); }) }));

import { createTask, updateTaskStatus } from "./actions";
import Home from "./page";

const mocks = {
  auth: jest.fn<Promise<{ user: { id: string } } | null>, []>(),
  createTask: jest.fn(),
  updateTask: jest.fn(),
  findTasks: jest.fn(),
  findWorkspaces: jest.fn(),
  findMembers: jest.fn(),
  revalidate: jest.mocked(revalidatePath),
};

describe("workspace authorization", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocks.auth.mockResolvedValue({ user: { id: "current-user" } });
  });

  describe("workspace data loading", () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mocks.auth.mockResolvedValue({ user: { id: "current-user" } });
    });

    it("starts task and member queries together and returns their results", async () => {
      const workspace = {
        id: "workspace-1", name: "Workspace",
        projects: [{ id: "project-1", name: "Project", description: "", workspaceId: "workspace-1" }],
      };
      const task = { id: "task-1", title: "Task", description: "", status: "TODO", priority: "MEDIUM", assignee: null };
      const member = { id: "current-user", name: "Member", email: null };
      let resolveTasks!: (value: (typeof task)[]) => void;
      mocks.findWorkspaces.mockResolvedValueOnce([workspace]);
      mocks.findTasks.mockImplementationOnce(() => new Promise((resolve) => { resolveTasks = resolve; }));
      mocks.findMembers.mockResolvedValueOnce([{ user: member }]);

      const result = Home({ searchParams: Promise.resolve({}) });
      await new Promise<void>((resolve) => setImmediate(resolve));
      try {
        expect(mocks.findTasks).toHaveBeenCalledTimes(1);
        expect(mocks.findMembers).toHaveBeenCalledTimes(1);
        expect(mocks.findTasks).toHaveBeenCalledWith(expect.objectContaining({
          where: { projectId: "project-1", project: { workspace: { memberships: { some: { userId: "current-user" } } } } },
        }));
        expect(mocks.findMembers).toHaveBeenCalledWith(expect.objectContaining({
          where: { workspaceId: "workspace-1", workspace: { memberships: { some: { userId: "current-user" } } } },
        }));
      } finally {
        resolveTasks([task]);
      }

      const page = await result;
      expect(page.props.children.props.value).toMatchObject({
        workspace, project: { ...workspace.projects[0], tasks: [task] }, members: [member],
      });
    });

    it("does not fetch tasks or members when there is no workspace", async () => {
      mocks.findWorkspaces.mockResolvedValueOnce([]);

      const page = await Home({ searchParams: Promise.resolve({}) });

      expect(mocks.findTasks).not.toHaveBeenCalled();
      expect(mocks.findMembers).not.toHaveBeenCalled();
      expect(page.props.children.props.value).toMatchObject({ project: null, members: [] });
    });

    it("loads members without fetching tasks when the workspace has no projects", async () => {
      const workspace = { id: "workspace-1", name: "Workspace", projects: [] };
      const member = { id: "current-user", name: "Member", email: null };
      mocks.findWorkspaces.mockResolvedValueOnce([workspace]);
      mocks.findMembers.mockResolvedValueOnce([{ user: member }]);

      const page = await Home({ searchParams: Promise.resolve({}) });

      expect(mocks.findTasks).not.toHaveBeenCalled();
      expect(page.props.children.props.value).toMatchObject({ workspace, project: null, members: [member] });
    });
  });

  it("scopes task status updates to the signed-in user's workspace", async () => {
    mocks.updateTask.mockResolvedValue({ count: 1 });
    const form = new FormData();
    form.set("taskId", "task-1");
    form.set("status", "DONE");

    await updateTaskStatus(form);

    expect(mocks.updateTask).toHaveBeenCalledWith({
      where: { id: "task-1", project: { workspace: { memberships: { some: { userId: "current-user" } } } } },
      data: { status: "DONE" },
    });
    expect(mocks.revalidate).toHaveBeenCalledWith("/");
  });

  it("rejects updates to tasks outside the user's workspace", async () => {
    mocks.updateTask.mockResolvedValue({ count: 0 });
    const form = new FormData();
    form.set("taskId", "other-task");
    form.set("status", "DONE");

    await expect(updateTaskStatus(form)).rejects.toThrow("access denied");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated task updates", async () => {
    mocks.auth.mockResolvedValue(null);
    await expect(updateTaskStatus(new FormData())).rejects.toThrow("Please sign in");
    expect(mocks.updateTask).not.toHaveBeenCalled();
  });

  it("rejects assigning a task to someone outside the workspace", async () => {
    mocks.createTask.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("Not found", {
      code: "P2025", clientVersion: "test",
    }));
    const form = new FormData();
    for (const [key, value] of Object.entries({
      workspaceId: "workspace-1", projectId: "project-1", title: "Test",
      description: "", priority: "HIGH", assigneeId: "outsider",
    })) form.set(key, value);

    await expect(createTask(form)).rejects.toThrow("assignee is not a workspace member");
    expect(mocks.createTask).toHaveBeenCalledWith({
      data: {
        title: "Test", description: "", priority: "HIGH",
        project: {
          connect: {
            id: "project-1", workspaceId: "workspace-1",
            workspace: { memberships: { some: { userId: "current-user" } } },
          },
        },
        assignee: { connect: { id: "outsider", memberships: { some: { workspaceId: "workspace-1" } } } },
      },
    });
  });

  it("returns validation errors without creating a task", async () => {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      workspaceId: "workspace-1", projectId: "project-1", title: " ",
      description: "", priority: "HIGH", assigneeId: "",
    })) form.set(key, value);

    await expect(createTask(form)).resolves.toEqual({
      error: "Enter a valid task title, description, priority, and assignee.",
    });
    expect(mocks.createTask).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });

  it("returns success after creating a task", async () => {
    mocks.createTask.mockResolvedValueOnce({});
    const form = new FormData();
    for (const [key, value] of Object.entries({
      workspaceId: "workspace-1", projectId: "project-1", title: "Test",
      description: "", priority: "HIGH", assigneeId: "",
    })) form.set(key, value);

    await expect(createTask(form)).resolves.toEqual({ error: null });
    expect(mocks.revalidate).toHaveBeenCalledWith("/");
  });
});

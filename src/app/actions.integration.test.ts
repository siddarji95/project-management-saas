import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { promisify } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { getDb } from "@/lib/db";

jest.mock("@/auth", () => ({ auth: () => mockAuth(), signIn: jest.fn(), signOut: jest.fn() }));
jest.mock("@/lib/db", () => ({ getDb: jest.fn() }));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));
jest.mock("next/navigation", () => ({
  redirect: () => { throw new Error("test redirect"); },
}));

import { createProject, createTask, createWorkspace, updateTaskStatus } from "./actions";
import Home from "./page";

const mockAuth = jest.fn<Promise<{ user: { id: string } } | null>, []>();
const describeIntegration = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIntegration("PostgreSQL actions", () => {
  const schema = `project_test_${randomUUID().replaceAll("-", "")}`;
  let admin: PrismaClient;
  let db: PrismaClient;
  let schemaCreated = false;

  beforeAll(async () => {
    const connectionString = process.env.TEST_DATABASE_URL;
    if (!connectionString) throw new Error("TEST_DATABASE_URL is not configured.");
    admin = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    await admin.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    schemaCreated = true;
    await promisify(execFile)(
      process.execPath,
      [
        resolve("node_modules", "node-pg-migrate", "bin", "node-pg-migrate.js"),
        "up", "--database-url-var", "TEST_DATABASE_URL", "--schema", schema, "--migrations-schema", schema,
      ],
      { env: process.env },
    );
    db = new PrismaClient({
      adapter: new PrismaPg({ connectionString }, { schema }),
    });
    jest.mocked(getDb).mockReturnValue(db);
    await db.user.createMany({
      data: [
        { id: "member", githubId: "github-member" },
        { id: "outsider", githubId: "github-outsider" },
      ],
    });
    mockAuth.mockResolvedValue({ user: { id: "member" } });
  }, 30000);

  afterAll(async () => {
    if (db) await db.$disconnect();
    if (admin) {
      try {
        if (schemaCreated) await admin.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
      } finally {
        await admin.$disconnect();
      }
    }
  });

  it("creates and moves tasks while enforcing workspace access and assignee membership", async () => {
    const workspaceForm = new FormData();
    workspaceForm.set("name", "Test workspace");
    await expect(createWorkspace(workspaceForm)).rejects.toThrow("test redirect");

    const membership = await db.membership.findFirstOrThrow({
      where: { userId: "member", role: "OWNER" },
    });
    const workspaceId = membership.workspaceId;

    const projectForm = new FormData();
    projectForm.set("workspaceId", workspaceId);
    projectForm.set("name", "Test project");
    projectForm.set("description", "");
    mockAuth.mockResolvedValue({ user: { id: "outsider" } });
    await expect(createProject(projectForm)).rejects.toThrow("access to this workspace");
    mockAuth.mockResolvedValue({ user: { id: "member" } });
    await expect(createProject(projectForm)).rejects.toThrow("test redirect");
    const project = await db.project.findFirstOrThrow({ where: { workspaceId } });
    const projectId = project.id;

    const taskForm = new FormData();
    for (const [key, value] of Object.entries({
      workspaceId, projectId, title: "Test 'quoted' task", description: "",
      priority: "HIGH", assigneeId: "outsider",
    })) taskForm.set(key, value);
    await expect(createTask(taskForm)).rejects.toThrow("assignee is not a workspace member");

    taskForm.set("assigneeId", "member");
    await expect(createTask(taskForm)).resolves.toEqual({ error: null });
    const task = await db.task.findFirstOrThrow({ where: { projectId } });
    expect(task.title).toBe("Test 'quoted' task");
    expect(task.status).toBe("TODO");

    const moveForm = new FormData();
    moveForm.set("taskId", task.id);
    moveForm.set("status", "DONE");
    mockAuth.mockResolvedValue({ user: { id: "outsider" } });
    await expect(updateTaskStatus(moveForm)).rejects.toThrow("access denied");
    expect((await db.task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("TODO");

    mockAuth.mockResolvedValue({ user: { id: "member" } });
    await updateTaskStatus(moveForm);
    expect((await db.task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("DONE");
    await expect(Home({ searchParams: Promise.resolve({ workspace: workspaceId, project: projectId }) })).resolves.toBeTruthy();
  });
});

import { auth } from '@/auth';
import { getDb } from '@/lib/db';
import Landing from './components/landing/Landing';
import Sidebar from './components/layout/Sidebar';
import Workspace from './components/workspace/Workspace';
import { WorkspaceDataProvider } from './context/WorkspaceContext';

type SearchParams = Promise<{ workspace?: string; project?: string; error?: string }>;

export const dynamic = 'force-dynamic';

/**
 * Renders sign-in or the selected workspace and project for the current user.
 * @param props.searchParams - URL parameters used to select a workspace, project, or error.
 */
export default async function Home({ searchParams }: { searchParams: SearchParams }) {
	const session = await auth();
	if (!session?.user?.id) return <Landing />;

	const params = await searchParams;
	const userId = session.user.id;
	const workspaces = await getDb().workspace.findMany({
		where: { memberships: { some: { userId } } },
		orderBy: { createdAt: 'asc' },
		select: {
			id: true,
			name: true,
			projects: {
				orderBy: { createdAt: 'asc' },
				select: { id: true, name: true, description: true, workspaceId: true },
			},
		},
	});
	const workspace = workspaces.find((item) => item.id === params.workspace) ?? workspaces[0];
	const selectedProject = workspace?.projects.find((item) => item.id === params.project) ?? workspace?.projects[0];
	const [tasks, memberships] = await Promise.all([
		selectedProject
			? getDb().task.findMany({
				where: { projectId: selectedProject.id, project: { workspace: { memberships: { some: { userId } } } } },
				orderBy: { createdAt: 'desc' },
				select: {
					id: true, title: true, description: true, status: true, priority: true,
					assignee: { select: { name: true, email: true } },
				},
			})
			: Promise.resolve([]),
		workspace
			? getDb().membership.findMany({
				where: { workspaceId: workspace.id, workspace: { memberships: { some: { userId } } } },
				select: { user: { select: { id: true, name: true, email: true } } },
			})
			: Promise.resolve([]),
	]);
	const project = selectedProject ? { ...selectedProject, tasks } : null;
	const members = memberships.map(({ user }) => user);
	const firstName = session.user.name?.split(' ')[0] || 'there';

	return (
		<div className="app-shell">
			<WorkspaceDataProvider value={{
				workspaces,
				workspace,
				project,
				members,
				user: session.user,
				firstName,
				error: params.error,
			}}
			>
				<Sidebar />
				<Workspace />
			</WorkspaceDataProvider>
		</div>
	);
}

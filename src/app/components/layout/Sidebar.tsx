import Link from 'next/link';
import { createProject, createWorkspace, signOutUser } from '../../actions';
import Brand from '../shared/Brand';

type Workspace = {
	id: string;
	name: string;
	projects: { id: string; name: string }[];
};

type SidebarProps = {
	workspaces: Workspace[];
	workspace?: Workspace;
	projectId?: string;
	user: { name?: string | null; email?: string | null };
};

export default function Sidebar({ workspaces, workspace, projectId, user }: SidebarProps) {
	return (
		<div className="sidebar" role="complementary">
			<Brand />
			<div className="sidebar-section-label">WORKSPACE</div>
			<div className="workspace-list">
				{workspaces.map((item) => (
					<Link
						key={item.id}
						className={`workspace-link ${item.id === workspace?.id ? 'active' : ''}`}
						aria-current={item.id === workspace?.id ? 'page' : undefined}
						href={`/?workspace=${encodeURIComponent(item.id)}`}
					>
						<span className="workspace-icon">{item.name.charAt(0).toUpperCase()}</span>
						<span>{item.name}</span>
					</Link>
				))}
			</div>
			<details className="side-details">
				<summary>+ New workspace</summary>
				<form action={createWorkspace} className="stack-form compact">
					<label htmlFor="workspace-name">Workspace name</label>
					<input id="workspace-name" name="name" placeholder="e.g. Studio North" maxLength={80} required />
					<button className="button primary" type="submit">Create workspace</button>
				</form>
			</details>

			{workspace && (
				<>
					<div className="sidebar-section-label projects-label">
						PROJECTS <span>{workspace.projects.length}</span>
					</div>
					<div className="project-list">
						{workspace.projects.map((item) => (
							<Link
								key={item.id}
								className={`project-link ${item.id === projectId ? 'active' : ''}`}
								aria-current={item.id === projectId ? 'page' : undefined}
								href={`/?workspace=${encodeURIComponent(workspace.id)}&project=${encodeURIComponent(item.id)}`}
							>
								<span className="project-bullet">#</span>{item.name}
							</Link>
						))}
					</div>
					<details className="side-details">
						<summary>+ New project</summary>
						<form action={createProject} className="stack-form compact">
							<input type="hidden" name="workspaceId" value={workspace.id} />
							<label htmlFor="project-name">Project name</label>
							<input id="project-name" name="name" placeholder="e.g. Website refresh" maxLength={80} required />
							<label htmlFor="project-description">Description</label>
							<textarea id="project-description" name="description" rows={2} maxLength={300} placeholder="What are you working on?" />
							<button className="button primary" type="submit">Create project</button>
						</form>
					</details>
				</>
			)}
			<div className="sidebar-bottom">
				<div className="profile">
					<span className="avatar">{(user.name || user.email || 'U').charAt(0).toUpperCase()}</span>
					<div>
						<strong>{user.name || 'Your account'}</strong>
						<small>{user.email || 'GitHub account'}</small>
					</div>
				</div>
				<form action={signOutUser}>
					<button className="sign-out">Sign out</button>
				</form>
			</div>
		</div>
	);
}

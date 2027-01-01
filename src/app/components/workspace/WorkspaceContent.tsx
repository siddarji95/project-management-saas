import type { BoardTask } from '@/lib/task-types';
import { createProject, createWorkspace } from '../../actions';
import Board from '../board/Board';
import TaskModal from '../tasks/TaskModal';

type WorkspaceContentProps = {
	workspace?: { id: string; name: string };
	project: { id: string; name: string; description: string; tasks: BoardTask[] } | null;
	members: { id: string; name: string | null; email: string | null }[];
	firstName: string;
	error?: string;
};

export default function WorkspaceContent({ workspace, project, members, firstName, error }: WorkspaceContentProps) {
	return (
		<div className="main-content" role="main">
			<div className="topbar">
				<span>
					Workspaces <span className="breadcrumb">/</span> {workspace?.name || 'Overview'}
					{project && <> <span className="breadcrumb">/</span> {project.name}</>}
				</span>
			</div>
			<div className="content">
				{error && <p className="alert" role="alert">{error}</p>}
				{!workspace ? (
					<div className="empty-state">
						<div className="eyebrow">GET STARTED</div>
						<h1>Welcome, {firstName}</h1>
						<p>Create a workspace to organize your projects and tasks.</p>
						<form action={createWorkspace} className="stack-form welcome-form">
							<label htmlFor="first-workspace">Workspace name</label>
							<input id="first-workspace" name="name" placeholder="e.g. My workspace" maxLength={80} required />
							<button className="button primary" type="submit">Create workspace</button>
						</form>
					</div>
				) : !project ? (
					<div className="empty-state">
						<div className="eyebrow">WORKSPACE</div>
						<h1>Create your first project</h1>
						<p>Projects help you organize and track work in {workspace.name}.</p>
						<form action={createProject} className="stack-form welcome-form">
							<input type="hidden" name="workspaceId" value={workspace.id} />
							<label htmlFor="first-project">Project name</label>
							<input id="first-project" name="name" placeholder="e.g. Website refresh" maxLength={80} required />
							<label htmlFor="first-description">Description <span className="optional">optional</span></label>
							<textarea id="first-description" name="description" rows={3} maxLength={300} placeholder="What's this project about?" />
							<button className="button primary" type="submit">Create project</button>
						</form>
					</div>
				) : (
					<>
						<div className="project-header">
							<div>
								<div className="eyebrow">PROJECT</div>
								<h1>{project.name}</h1>
								<p>{project.description || "Track and manage your project's tasks."}</p>
							</div>
							<TaskModal key={project.id} workspaceId={workspace.id} projectId={project.id} members={members} />
						</div>
						<div className="board-tabs">
							<span className="selected-tab">Board view</span>
							<span className="task-total">{project.tasks.length} {project.tasks.length === 1 ? 'task' : 'tasks'}</span>
						</div>
						<Board tasks={project.tasks} />
					</>
				)}
			</div>
		</div>
	);
}

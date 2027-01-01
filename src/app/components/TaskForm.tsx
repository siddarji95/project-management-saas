import type { FormEventHandler } from 'react';

type TaskFormProps = {
	workspaceId: string;
	projectId: string;
	members: { id: string; name: string | null; email: string | null }[];
	pending: boolean;
	error: string;
	onSubmit: FormEventHandler<HTMLFormElement>;
};

export default function TaskForm({ workspaceId, projectId, members, pending, error, onSubmit }: TaskFormProps) {
	return (
		<div className="create-task">
			<div>
				<h2 id="create-task-heading">Create a task</h2>
				<p>Add work to this project&apos;s board.</p>
			</div>
			{error && <p className="alert" role="alert">{error}</p>}
			<form onSubmit={onSubmit} className="task-form">
				<input type="hidden" name="workspaceId" value={workspaceId} />
				<input type="hidden" name="projectId" value={projectId} />
				<label>
					Task name
					<input name="title" placeholder="What needs doing?" maxLength={120} autoFocus required />
				</label>
				<label>
					Description <span className="optional">optional</span>
					<input name="description" placeholder="Add a little context" maxLength={500} />
				</label>
				<label>
					Priority
					<select name="priority" defaultValue="MEDIUM">
						<option value="LOW">Low</option>
						<option value="MEDIUM">Medium</option>
						<option value="HIGH">High</option>
					</select>
				</label>
				<label>
					Assignee
					<select name="assigneeId" defaultValue="">
						<option value="">Unassigned</option>
						{members.map((user) => (
							<option key={user.id} value={user.id}>{user.name || user.email || 'Workspace member'}</option>
						))}
					</select>
				</label>
				<button className="button primary" type="submit" disabled={pending}>
					{pending ? 'Creating...' : 'Create task'}
				</button>
			</form>
		</div>
	);
}

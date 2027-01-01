import type { ChangeEvent, DragEvent } from 'react';
import { isTaskStatus } from '@/lib/task-types';
import type { BoardTask, TaskStatus } from '@/lib/task-types';
import { columns } from '../board/board-columns';
import { startTaskDrag } from '../board/task-drag';

type TaskCardProps = {
	task: BoardTask;
	pending: boolean;
	onMove: (taskId: string, status: TaskStatus) => void;
};

export default function TaskCard({ task, pending, onMove }: TaskCardProps) {
	function handleDragStart(event: DragEvent<HTMLDivElement>) {
		startTaskDrag(event.dataTransfer, task.id);
	}

	function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
		const status = event.target.value;
		if (isTaskStatus(status)) onMove(task.id, status);
	}

	return (
		<div
			className="task-card"
			role="article"
			draggable={!pending}
			onDragStart={handleDragStart}
		>
			<div className="task-top">
				<span className={`priority ${task.priority.toLowerCase()}`}>{task.priority.toLowerCase()}</span>
				<span className="drag-hint" aria-hidden="true">::</span>
			</div>
			<h4>{task.title}</h4>
			{task.description && <p>{task.description}</p>}
			<div className="task-footer">
				<span className="assignee">
					<span className="avatar small">{(task.assignee?.name || task.assignee?.email || '?').charAt(0).toUpperCase()}</span>
					{task.assignee?.name || task.assignee?.email || 'Unassigned'}
				</span>
			</div>
			<label className="move-label">
				Move to
				<select
					aria-label={`Move ${task.title} to`}
					disabled={pending}
					value={task.status}
					onChange={handleStatusChange}
				>
					{columns.map((option) => (
						<option key={option.id} value={option.id}>{option.label}</option>
					))}
				</select>
			</label>
		</div>
	);
}

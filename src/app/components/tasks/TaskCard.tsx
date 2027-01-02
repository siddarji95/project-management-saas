import type { ChangeEvent, DragEvent } from 'react';
import { isTaskStatus } from '@/lib/task-types';
import type { BoardTask } from '@/lib/task-types';
import { columns } from '../board/board-columns';
import { startTaskDrag } from '../board/task-drag';
import { moveTask } from '../board/move-task';

type TaskCardProps = {
	task: BoardTask;
};

export default function TaskCard({ task }: TaskCardProps) {
	function handleDragStart(event: DragEvent<HTMLDivElement>) {
		startTaskDrag(event.dataTransfer, task.id);
	}

	function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
		const status = event.target.value;
		if (isTaskStatus(status)) void moveTask(task.id, status);
	}

	return (
		<div
			className="task-card"
			role="article"
			draggable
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

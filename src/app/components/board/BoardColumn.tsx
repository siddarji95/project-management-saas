import type { DragEvent } from 'react';
import type { BoardTask, TaskStatus } from '@/lib/task-types';
import TaskCard from '../tasks/TaskCard';
import { getDraggedTaskId, isTaskDrag } from './task-drag';

type BoardColumnProps = {
	column: { id: TaskStatus; label: string; className: string };
	tasks: BoardTask[];
	validTaskIds: ReadonlySet<string>;
	pending: boolean;
	onMove: (taskId: string, status: TaskStatus) => void;
};

export default function BoardColumn({ column, tasks, validTaskIds, pending, onMove }: BoardColumnProps) {
	function handleDragOver(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		event.dataTransfer.dropEffect = !pending && isTaskDrag(event.dataTransfer) ? 'move' : 'none';
	}

	function handleDrop(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		const taskId = getDraggedTaskId(event.dataTransfer, validTaskIds);
		if (taskId && !pending) onMove(taskId, column.id);
	}

	return (
		<div
			className="board-column"
			role="region"
			aria-label={`${column.label} tasks`}
			onDragOver={handleDragOver}
			onDrop={handleDrop}
		>
			<div className="column-heading">
				<h3>
					<span className={`status-dot ${column.className}`} />
					{column.label}
				</h3>
				<span className="count">{tasks.length}</span>
			</div>
			<div className="task-list">
				{tasks.map((task) => (
					<TaskCard key={task.id} task={task} pending={pending} onMove={onMove} />
				))}
				{tasks.length === 0 && <p className="empty-column">No tasks here yet</p>}
			</div>
		</div>
	);
}

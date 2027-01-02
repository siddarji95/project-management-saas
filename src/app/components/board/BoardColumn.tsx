import type { DragEvent } from 'react';
import type { BoardTask, TaskStatus } from '@/lib/task-types';
import TaskCard from '../tasks/TaskCard';
import { getDraggedTaskId, isTaskDrag } from './task-drag';
import { moveTask } from './move-task';

type BoardColumnProps = {
	column: { id: TaskStatus; label: string; className: string };
	tasks: BoardTask[];
	validTaskIds: ReadonlySet<string>;
	isDropTarget: boolean;
	isDragSource: boolean;
	onDragStart: (status: TaskStatus) => void;
	onDragHover: (status: TaskStatus) => void;
	onDragLeave: (status: TaskStatus) => void;
};

export default function BoardColumn({ column, tasks, validTaskIds, isDropTarget, isDragSource, onDragStart, onDragHover, onDragLeave }: BoardColumnProps) {

	function handleDragStart(event: DragEvent<HTMLDivElement>) {
		if (isTaskDrag(event.dataTransfer)) onDragStart(column.id);
	}

	function handleDragOver(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		const canDrop = !isDragSource && isTaskDrag(event.dataTransfer);
		event.dataTransfer.dropEffect = canDrop ? 'move' : 'none';
		if (canDrop) onDragHover(column.id);
	}

	function handleDragLeave(event: DragEvent<HTMLDivElement>) {
		if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
			onDragLeave(column.id);
		}
	}

	function handleDrop(event: DragEvent<HTMLDivElement>) {
		event.preventDefault();
		const taskId = getDraggedTaskId(event.dataTransfer, validTaskIds);
		if (taskId && !isDragSource) void moveTask(taskId, column.id);
	}

	return (
		<div
			className={`board-column${isDropTarget && !isDragSource ? ' drop-target' : ''}`}
			role="region"
			aria-label={`${column.label} tasks`}
			onDragStart={handleDragStart}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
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
					<TaskCard key={task.id} task={task} />
				))}
				{tasks.length === 0 && <p className="empty-column">No tasks here yet</p>}
			</div>
		</div>
	);
}

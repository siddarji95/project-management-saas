'use client';

import { useState, useTransition } from 'react';
import type { BoardTask, TaskStatus } from '@/lib/task-types';
import { updateTaskStatus } from '../../actions';
import BoardColumn from './BoardColumn';
import { columns } from './board-columns';

/**
 * Renders tasks in status columns with drag-and-drop and status-menu controls.
 * @param props.tasks - Tasks to display on the board.
 */
export default function Board({ tasks }: { tasks: BoardTask[] }) {
	const [error, setError] = useState('');
	const [pending, startTransition] = useTransition();
	const validTaskIds = new Set(tasks.map((task) => task.id));

	/**
	 * Requests a task status change and displays an error if the update fails.
	 * @param taskId - ID of the task to move.
	 * @param status - Destination status.
	 */
	function moveTask(taskId: string, status: TaskStatus) {
		setError('');
		const formData = new FormData();
		formData.set('taskId', taskId);
		formData.set('status', status);
		startTransition(async () => {
			try {
				await updateTaskStatus(formData);
			} catch {
				setError('Could not move the task. Please refresh and try again.');
			}
		});
	}

	return (
		<>
			{error && <p className="alert" role="alert">{error}</p>}
			<div className="board" aria-busy={pending}>
				{columns.map((column) => (
					<BoardColumn
						key={column.id}
						column={column}
						tasks={tasks.filter((task) => task.status === column.id)}
						validTaskIds={validTaskIds}
						pending={pending}
						onMove={moveTask}
					/>
				))}
			</div>
			<p className="board-tip">Drag tasks between columns, or use the move menu on each card.</p>
		</>
	);
}

'use client';

import { useState } from 'react';
import type { BoardTask, TaskStatus } from '@/lib/task-types';
import BoardColumn from './BoardColumn';
import { columns } from './board-columns';

/**
 * Renders tasks in status columns with drag-and-drop and status-menu controls.
 * @param props.tasks - Tasks to display on the board.
 */
export default function Board({ tasks }: { tasks: BoardTask[] }) {
	const [hoveredColumn, setHoveredColumn] = useState<TaskStatus | null>(null);
	const [dragSource, setDragSource] = useState<TaskStatus | null>(null);
	const validTaskIds = new Set(tasks.map((task) => task.id));

	function handleDragStart(status: TaskStatus) {
		setDragSource(status);
	}

	function handleDragHover(status: TaskStatus) {
		setHoveredColumn(status);
	}

	function handleDragEnd() {
		setHoveredColumn(null);
		setDragSource(null);
	}

	function handleDragLeave(status: TaskStatus) {
		setHoveredColumn((current) => current === status ? null : current);
	}

	return (
		<>
			<div
				className="board"
				onDragEnd={handleDragEnd}
			>
				{columns.map((column) => (
					<BoardColumn
						key={column.id}
						column={column}
						tasks={tasks.filter((task) => task.status === column.id)}
						validTaskIds={validTaskIds}
						isDropTarget={hoveredColumn === column.id}
						isDragSource={dragSource === column.id}
						onDragStart={handleDragStart}
						onDragHover={handleDragHover}
						onDragLeave={handleDragLeave}
					/>
				))}
			</div>
			<p className="board-tip">Drag tasks between columns, or use the move menu on each card.</p>
		</>
	);
}

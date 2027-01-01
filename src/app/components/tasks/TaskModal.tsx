'use client';

import { useState, useTransition } from 'react';
import type { FormEvent, KeyboardEvent, MouseEvent } from 'react';
import { createTask } from '../../actions';
import TaskForm from './TaskForm';

type TaskModalProps = {
	workspaceId: string;
	projectId: string;
	members: { id: string; name: string | null; email: string | null }[];
};

export default function TaskModal({ workspaceId, projectId, members }: TaskModalProps) {
	const [modalState, setModalState] = useState<'initial' | 'open' | 'closed'>('initial');
	const [pending, startTransition] = useTransition();
	const [error, setError] = useState('');

	function openModal() {
		setModalState('open');
	}

	function closeModal() {
		if (!pending) {
			setModalState('closed');
			setError('');
		}
	}

	function handleOverlayClick(event: MouseEvent<HTMLDivElement>) {
		if (event.target === event.currentTarget) closeModal();
	}

	function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		if (event.key === 'Escape') {
			event.preventDefault();
			closeModal();
			return;
		}
	}

	function handleSubmitTask(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (pending) return;
		const formData = new FormData(event.currentTarget);
		setError('');
		startTransition(async () => {
			try {
				const result = await createTask(formData);
				if (result.error) {
					setError(result.error);
				} else {
					setModalState('closed');
				}
			} catch {
				setError('Could not create the task. Please refresh and try again.');
			}
		});
	}

	return (
		<>
			<button
				key={modalState}
				className="button primary add-task-link"
				type="button"
				aria-haspopup="dialog"
				autoFocus={modalState === 'closed'}
				onClick={openModal}
			>
				+ Add a task
			</button>
			{modalState === 'open' && (
				<div className="modal-overlay" onClick={handleOverlayClick}>
					<div
						className="task-modal"
						role="dialog"
						aria-modal="true"
						aria-labelledby="create-task-heading"
						tabIndex={-1}
						onKeyDown={handleKeyDown}
					>
						<button
							className="modal-close"
							type="button"
							aria-label="Close task modal"
							disabled={pending}
							onClick={closeModal}
						>
							&times;
						</button>
						<TaskForm
							workspaceId={workspaceId}
							projectId={projectId}
							members={members}
							pending={pending}
							error={error}
							onSubmit={handleSubmitTask}
						/>
					</div>
				</div>
			)}
		</>
	);
}

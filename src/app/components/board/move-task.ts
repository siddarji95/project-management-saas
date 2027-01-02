import type { TaskStatus } from '@/lib/task-types';
import { updateTaskStatus } from '../../actions';
import { showError } from '../shared/ErrorAlert';

export async function moveTask(taskId: string, status: TaskStatus) {
	const formData = new FormData();
	formData.set('taskId', taskId);
	formData.set('status', status);
	try {
		await updateTaskStatus(formData);
	} catch {
		showError('Could not move the task. Please refresh and try again.');
	}
}

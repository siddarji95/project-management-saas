import { useState } from 'react';
import { createTask } from '../../actions';
import TaskModal from './TaskModal';

jest.mock('react', () => ({
	...jest.requireActual('react'),
	useState: jest.fn(),
}));
jest.mock('../../actions', () => ({ createTask: jest.fn() }));
jest.mock('../../context/WorkspaceContext', () => ({
	useWorkspaceData: () => ({ workspace: { id: 'workspace' }, project: { id: 'project' } }),
}));

it('shows validation errors and closes after a successful retry', async () => {
	const setModalState = jest.fn();
	const setError = jest.fn();
	jest.mocked(useState)
		.mockReturnValueOnce(['open', setModalState])
		.mockReturnValueOnce(['', setError]);
	let resolveTask!: (result: { error: string | null }) => void;
	jest.mocked(createTask).mockReturnValueOnce(new Promise((resolve) => { resolveTask = resolve; }));

	const modal = TaskModal();
	if (!modal) throw new Error('Expected the task modal');
	const submit = modal.props.children[1].props.children.props.children[1].props.onSubmit;
	const event = { preventDefault: jest.fn(), currentTarget: undefined };
	const firstSubmit = submit(event);
	expect(createTask).toHaveBeenCalledTimes(1);
	expect(setModalState).not.toHaveBeenCalledWith('closed');

	resolveTask({ error: 'Invalid task' });
	await firstSubmit;
	expect(setError).toHaveBeenLastCalledWith('Invalid task');
	expect(setModalState).not.toHaveBeenCalledWith('closed');

	jest.mocked(createTask).mockResolvedValueOnce({ error: null });
	await submit(event);
	expect(createTask).toHaveBeenCalledTimes(2);
	expect(setModalState).toHaveBeenCalledWith('closed');
});

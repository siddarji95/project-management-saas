import { updateTaskStatus } from '../../actions';
import { showError } from '../shared/ErrorAlert';
import { moveTask } from './move-task';

jest.mock('../../actions', () => ({ updateTaskStatus: jest.fn() }));
jest.mock('../shared/ErrorAlert', () => ({ showError: jest.fn() }));

it('reports failed moves and allows a retry', async () => {
	jest.mocked(updateTaskStatus).mockRejectedValueOnce(new Error('Failed'));

	await moveTask('task-1', 'DONE');
	expect(updateTaskStatus).toHaveBeenCalledTimes(1);
	expect(showError).toHaveBeenCalledWith('Could not move the task. Please refresh and try again.');

	jest.mocked(updateTaskStatus).mockResolvedValueOnce(undefined);
	await moveTask('task-1', 'DONE');
	expect(updateTaskStatus).toHaveBeenCalledTimes(2);
	expect(showError).toHaveBeenCalledTimes(1);
});

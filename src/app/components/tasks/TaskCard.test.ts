import { moveTask } from '../board/move-task';
import TaskCard from './TaskCard';

jest.mock('../board/move-task', () => ({ moveTask: jest.fn() }));

it('moves a task from its status menu', () => {
	const task = {
		id: 'task-1', title: 'A task', description: '', status: 'TODO' as const,
		priority: 'MEDIUM' as const, assignee: null,
	};
	const card = TaskCard({ task });
	const select = card.props.children[4].props.children[1];
	select.props.onChange({ target: { value: 'DONE' } });
	expect(moveTask).toHaveBeenCalledWith('task-1', 'DONE');
	select.props.onChange({ target: { value: 'INVALID' } });
	expect(moveTask).toHaveBeenCalledTimes(1);
});

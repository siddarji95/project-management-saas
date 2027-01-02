import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import BoardColumn from './BoardColumn';
import { moveTask } from './move-task';

jest.mock('./move-task', () => ({ moveTask: jest.fn() }));

beforeEach(() => {
	jest.mocked(moveTask).mockReset();
});

const props = {
	column: { id: 'TODO' as const, label: 'To do', className: 'todo' },
	validTaskIds: new Set<string>(),
	isDragSource: false,
	onDragStart: jest.fn(),
	onDragHover: jest.fn(),
	onDragLeave: jest.fn(),
};

describe('board column drop target', () => {
	it('outlines an empty hovered column without hiding its message', () => {
		const html = renderToStaticMarkup(createElement(BoardColumn, { ...props, tasks: [], isDropTarget: true }));
		expect(html).toContain('class="board-column drop-target"');
		expect(html).toContain('No tasks here yet');
	});

	it('outlines a populated hovered column', () => {
		const task = {
			id: 'task-1', title: 'A task', description: '', status: 'TODO' as const,
			priority: 'MEDIUM' as const, assignee: null,
		};
		const html = renderToStaticMarkup(createElement(BoardColumn, { ...props, tasks: [task], isDropTarget: true }));
		expect(html).toContain('A task');
		expect(html).toContain('class="board-column drop-target"');
	});

	it('does not outline a column when not hovered', () => {
		const html = renderToStaticMarkup(createElement(BoardColumn, { ...props, tasks: [], isDropTarget: false }));
		expect(html).toContain('No tasks here yet');
		expect(html).not.toContain('drop-target');
	});

	it('only activates a drop target for task drags', () => {
		const onDragHover = jest.fn();
		const column = BoardColumn({ ...props, tasks: [], isDropTarget: false, onDragHover });
		const event = {
			preventDefault: jest.fn(),
			dataTransfer: { types: ['application/x-project-task-id'], dropEffect: 'none' },
		};
		column.props.onDragOver(event);
		expect(onDragHover).toHaveBeenCalledWith('TODO');
		expect(event.dataTransfer.dropEffect).toBe('move');

		onDragHover.mockClear();
		event.dataTransfer.types = ['text/plain'];
		column.props.onDragOver(event);
		expect(onDragHover).not.toHaveBeenCalled();
		expect(event.dataTransfer.dropEffect).toBe('none');

	});

	it('records the source column when a task drag starts', () => {
		const onDragStart = jest.fn();
		const column = BoardColumn({ ...props, tasks: [], isDropTarget: false, onDragStart });
		column.props.onDragStart({ dataTransfer: { types: ['application/x-project-task-id'] } });
		expect(onDragStart).toHaveBeenCalledWith('TODO');
	});

	it('does not show or accept a drop on the source column', () => {
		const onDragHover = jest.fn();
		const sourceProps = { ...props, tasks: [], isDropTarget: true, isDragSource: true, onDragHover, validTaskIds: new Set(['task-1']) };
		const html = renderToStaticMarkup(createElement(BoardColumn, sourceProps));
		expect(html).not.toContain('drop-target');

		const column = BoardColumn(sourceProps);
		const event = {
			preventDefault: jest.fn(),
			dataTransfer: { types: ['application/x-project-task-id'], dropEffect: 'move', getData: () => 'task-1' },
		};
		column.props.onDragOver(event);
		column.props.onDrop(event);
		expect(onDragHover).not.toHaveBeenCalled();
		expect(event.dataTransfer.dropEffect).toBe('none');
		expect(moveTask).not.toHaveBeenCalled();
	});

	it('moves a valid task when dropped on a different column', () => {
		const column = BoardColumn({ ...props, tasks: [], isDropTarget: true, validTaskIds: new Set(['task-1']) });
		column.props.onDrop({
			preventDefault: jest.fn(),
			dataTransfer: { types: ['application/x-project-task-id'], getData: () => 'task-1' },
		});
		expect(moveTask).toHaveBeenCalledWith('task-1', 'TODO');
	});
});

import { useEffect, useState } from 'react';
import ErrorAlert, { showError } from './ErrorAlert';

jest.mock('react', () => ({
	...jest.requireActual('react'),
	useEffect: jest.fn(),
	useState: jest.fn(),
}));

it('displays errors, restarts dismissal on a new error, and cleans up', () => {
	jest.useFakeTimers();
	const target = new EventTarget();
	Object.defineProperty(globalThis, 'window', { value: target, configurable: true });
	const setMessage = jest.fn();
	jest.mocked(useState).mockReturnValue(['', setMessage]);

	try {
		ErrorAlert();
		const cleanup = jest.mocked(useEffect).mock.calls[0][0]();

		showError('First error');
		expect(setMessage).toHaveBeenLastCalledWith('First error');
		jest.advanceTimersByTime(4000);
		showError('Second error');
		expect(setMessage).toHaveBeenLastCalledWith('Second error');
		jest.advanceTimersByTime(1000);
		expect(setMessage).toHaveBeenCalledTimes(2);
		jest.advanceTimersByTime(4000);
		expect(setMessage).toHaveBeenLastCalledWith('');

		showError('Third error');
		if (typeof cleanup === 'function') cleanup();
		jest.advanceTimersByTime(5000);
		showError('After cleanup');
		expect(setMessage).toHaveBeenLastCalledWith('Third error');
	} finally {
		Reflect.deleteProperty(globalThis, 'window');
		jest.useRealTimers();
	}
});

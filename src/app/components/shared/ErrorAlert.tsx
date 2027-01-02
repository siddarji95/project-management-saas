'use client';

import { useEffect, useState } from 'react';

const errorEvent = 'app-error';

export function showError(message: string) {
	window.dispatchEvent(new CustomEvent(errorEvent, { detail: message }));
}

export default function ErrorAlert() {
	const [message, setMessage] = useState('');

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;

		function handleError(event: Event) {
			if (!(event instanceof CustomEvent) || typeof event.detail !== 'string') return;

			clearTimeout(timer);
			setMessage(event.detail);
			timer = setTimeout(() => setMessage(''), 5000);
		}

		window.addEventListener(errorEvent, handleError);
		return () => {
			window.removeEventListener(errorEvent, handleError);
			clearTimeout(timer);
		};
	}, []);

	return message ? <div className="alert" role="alert">{message}</div> : null;
}

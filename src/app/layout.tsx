import type { Metadata } from 'next';
import ErrorAlert from './components/shared/ErrorAlert';
import './globals.css';

export const metadata: Metadata = {
	title: 'Project Management',
	description: 'A calmer space for projects, tasks, and progress.',
};

/**
 * Wraps every page with the document structure and global styles.
 * @param props.children - Page content rendered inside the document body.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return <html lang="en"><body><ErrorAlert />{children}</body></html>;
}

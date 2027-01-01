'use client';

import { createContext, useContext } from 'react';
import type { BoardTask } from '@/lib/task-types';

type Workspace = {
	id: string;
	name: string;
	projects: { id: string; name: string; description?: string; workspaceId?: string }[];
};

type Project = {
	id: string;
	name: string;
	description: string;
	tasks: BoardTask[];
};

type WorkspaceData = {
	workspaces: Workspace[];
	workspace?: Workspace;
	project: Project | null;
	members: { id: string; name: string | null; email: string | null }[];
	user: { name?: string | null; email?: string | null };
	firstName: string;
	error?: string;
};

const WorkspaceDataContext = createContext<WorkspaceData | null>(null);

export function WorkspaceDataProvider({ value, children }: { value: WorkspaceData; children: React.ReactNode }) {
	return <WorkspaceDataContext.Provider value={value}>{children}</WorkspaceDataContext.Provider>;
}

export function useWorkspaceData() {
	const value = useContext(WorkspaceDataContext);
	if (!value) {
		throw new Error('useWorkspaceData must be used within WorkspaceDataProvider.');
	}
	return value;
}


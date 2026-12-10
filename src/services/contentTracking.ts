export interface TrackedNote {
	path: string;
	fileClass: string;
	timeEntries: { startTime: string; endTime?: string }[];
}

export function planContentPomodoro(input: {
	notes: TrackedNote[];
	targetPath: string;
	now: string;
}): { notes: TrackedNote[] } {
	return {
		notes: input.notes.map((note) =>
			note.path === input.targetPath
				? { ...note, timeEntries: [...note.timeEntries, { startTime: input.now }] }
				: note
		),
	};
}

export function saveContentDependency(input: {
	frontmatter: Record<string, unknown>;
	dependency: { uid: string; reltype: string };
}): { frontmatter: Record<string, unknown> } {
	const blockedBy = Array.isArray(input.frontmatter.blockedBy) ? [...input.frontmatter.blockedBy] : [];
	blockedBy.push(input.dependency);
	return { frontmatter: { ...input.frontmatter, blockedBy } };
}

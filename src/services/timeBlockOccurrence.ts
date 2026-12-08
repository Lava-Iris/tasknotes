import { matchCovers } from "./timeBlockCovers";

export interface TimeBlockWindow {
	path: string;
	covers: string[];
	windowStart: string;
	windowEnd: string;
	nextStart: string;
	completeInstances: string[];
}

export interface CoveredNote {
	path: string;
	fileClass: string;
	timeEntries: { startTime: string }[];
}

export interface CheckTimeBlockInput {
	block: TimeBlockWindow;
	notes: CoveredNote[];
	now: string;
	obsidianWasClosed: boolean;
	hangPaths: string[];
}

export interface CheckTimeBlockResult {
	completeInstances: string[];
	ranOnLaunch: boolean;
	reports: string[];
}

function startsDuring(start: string, windowStart: string, windowEnd: string): boolean {
	return start >= windowStart && start < windowEnd;
}

export function checkTimeBlockOccurrence(input: CheckTimeBlockInput): CheckTimeBlockResult {
	const hung = new Set(input.hangPaths);
	const reports = input.hangPaths.filter((notePath) => input.notes.some((note) => note.path === notePath));
	const available = input.notes.filter((note) => !hung.has(note.path));
	const matched = matchCovers(input.block.covers, available);
	const overlapped = matched.some((note) =>
		note.timeEntries.some((entry) =>
			startsDuring(entry.startTime, input.block.windowStart, input.block.windowEnd)
		)
	);
	const date = input.block.windowStart.slice(0, 10);
	const completeInstances = [...input.block.completeInstances];
	if (overlapped && !completeInstances.includes(date)) {
		completeInstances.push(date);
	}
	return {
		completeInstances,
		ranOnLaunch: input.obsidianWasClosed,
		reports,
	};
}

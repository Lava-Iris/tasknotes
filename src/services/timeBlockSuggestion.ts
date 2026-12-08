import { matchCovers } from "./timeBlockCovers";

const HIDDEN_STATUS = new Set(["done", "expired", "archived", "backburner"]);
const STATUS_RANK: Record<string, number> = { active: 0, "in-review": 1, todo: 2 };
const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };

export interface SuggestionNote {
	path: string;
	fileClass: string;
	status: string;
	due?: string;
	priority?: string;
}

export interface BuildTimeBlockListInput {
	covers: string[];
	started: boolean;
	now: string;
	notes: SuggestionNote[];
	hangPaths: string[];
}

export interface TimeBlockListResult {
	paths: string[];
	blockRunning: boolean;
	error?: string;
}

export function onScheduledStart(input: {
	startedByUser: boolean;
	scheduledStart: string;
	now: string;
}): { timerStarted: boolean } {
	return { timerStarted: input.startedByUser };
}

export function onOtherBlockScheduled(input: {
	currentRunning: boolean;
	otherStart: string;
	now: string;
}): { currentRunning: boolean; reminderFired: boolean } {
	return { currentRunning: input.currentRunning, reminderFired: true };
}

export function buildTimeBlockList(input: BuildTimeBlockListInput): TimeBlockListResult {
	const hung = new Set(input.hangPaths);
	const errors = input.notes.filter((note) => hung.has(note.path)).map((note) => note.path);
	const ready = input.notes.filter((note) => !hung.has(note.path));
	const matched = matchCovers(input.covers, ready).filter((note) => !HIDDEN_STATUS.has(note.status));
	matched.sort((left, right) => {
		const due = (left.due ?? "").localeCompare(right.due ?? "");
		if (due !== 0) {
			return due;
		}
		const priority = (PRIORITY_RANK[left.priority ?? ""] ?? 9) - (PRIORITY_RANK[right.priority ?? ""] ?? 9);
		if (priority !== 0) {
			return priority;
		}
		return (STATUS_RANK[left.status] ?? 9) - (STATUS_RANK[right.status] ?? 9);
	});
	return {
		paths: matched.map((note) => note.path),
		blockRunning: input.started,
		error: errors.length > 0 ? errors.join(", ") : undefined,
	};
}

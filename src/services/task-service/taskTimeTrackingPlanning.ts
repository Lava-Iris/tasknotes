import {
	buildDeleteTimeEntryPlan,
	buildStartTimeTrackingPlan,
	buildStopTimeTrackingPlan,
	removeTimeEntryDuration,
	sanitizeTimeEntries,
} from "@tasknotes/model/time";
import type { TimeEntry } from "../../types";

export type {
	DeleteTimeEntryPlan,
	StartTimeTrackingPlan,
	StopTimeTrackingPlan,
} from "@tasknotes/model/time";

export {
	buildDeleteTimeEntryPlan,
	buildStartTimeTrackingPlan,
	buildStopTimeTrackingPlan,
	removeTimeEntryDuration,
	sanitizeTimeEntries,
};

export interface ApplyStartTimeTrackingFrontmatterInput {
	frontmatter: Record<string, unknown>;
	timeEntriesField: string;
	newEntry: TimeEntry;
}

export interface ApplyStopTimeTrackingFrontmatterInput {
	frontmatter: Record<string, unknown>;
	timeEntriesField: string;
	activeSession: TimeEntry;
	stopTimestamp: string;
}

export interface ApplyDeleteTimeEntryFrontmatterInput {
	frontmatter: Record<string, unknown>;
	timeEntriesField: string;
	timeEntryIndex: number;
}

export function applyStartTimeTrackingFrontmatterChange({
	frontmatter,
	timeEntriesField,
	newEntry,
}: ApplyStartTimeTrackingFrontmatterInput): void {
	if (!frontmatter[timeEntriesField]) {
		frontmatter[timeEntriesField] = [];
	}
	if (Array.isArray(frontmatter[timeEntriesField])) {
		frontmatter[timeEntriesField] = (
			frontmatter[timeEntriesField] as TimeEntry[]
		).map(removeTimeEntryDuration);
	}

	(frontmatter[timeEntriesField] as TimeEntry[]).push(newEntry);
}

export function applyDeleteTimeEntryFrontmatterChange({
	frontmatter,
	timeEntriesField,
	timeEntryIndex,
}: ApplyDeleteTimeEntryFrontmatterInput): void {
	if (frontmatter[timeEntriesField] && Array.isArray(frontmatter[timeEntriesField])) {
		frontmatter[timeEntriesField] = (frontmatter[timeEntriesField] as TimeEntry[]).filter(
			(_, index) => index !== timeEntryIndex
		);
	}
}

export function applyStopTimeTrackingFrontmatterChange({
	frontmatter,
	timeEntriesField,
	activeSession,
	stopTimestamp,
}: ApplyStopTimeTrackingFrontmatterInput): void {
	if (frontmatter[timeEntriesField] && Array.isArray(frontmatter[timeEntriesField])) {
		const timeEntries = (frontmatter[timeEntriesField] as TimeEntry[]).map(
			removeTimeEntryDuration
		);
		const entryIndex = timeEntries.findIndex(
			(entry) => entry.startTime === activeSession.startTime && !entry.endTime
		);

		if (entryIndex !== -1) {
			timeEntries[entryIndex].endTime = stopTimestamp;
		}
		frontmatter[timeEntriesField] = timeEntries;
	}
}

const BLOCKED_START = new Set(["done", "expired", "archived", "backburner"]);

export interface NoteTimerNote {
	path: string;
	status?: string;
	hasStatusField: boolean;
	timeEntries: { startTime: string; endTime?: string }[];
	compulsory: boolean;
	reminders: { description: string }[];
}

export interface PlanNoteTimerInput {
	command:
		| "start"
		| "pause"
		| "stop"
		| "tick"
		| "end"
		| "dismiss"
		| "launch"
		| "cancel"
		| "refresh";
	notes: NoteTimerNote[];
	targetPath: string;
	now: string;
	plannedEnd?: string;
	closedAt?: string;
	hangPaths?: string[];
}

export interface PlanNoteTimerResult {
	notes: NoteTimerNote[];
	rows: { path: string }[];
	control?: string;
	message?: string;
	error?: string;
	promptShown?: boolean;
	closedTimeIncluded?: boolean;
	reminderShown?: boolean;
	running?: boolean;
	closedAtShown?: string;
	loggedTimeEditable?: boolean;
}

function timerOpen(note: NoteTimerNote | undefined): boolean {
	return note?.timeEntries.some((entry) => entry.endTime === undefined) ?? false;
}

function closeTimer(note: NoteTimerNote, now: string): NoteTimerNote {
	return {
		...note,
		timeEntries: note.timeEntries.map((entry) =>
			entry.endTime === undefined ? { ...entry, endTime: now } : entry
		),
	};
}

export function planNoteTimer(input: PlanNoteTimerInput): PlanNoteTimerResult {
	const target = input.notes.find((note) => note.path === input.targetPath);
	if (input.command === "refresh") {
		const hung = new Set(input.hangPaths ?? []);
		const missed = input.notes.filter((note) => hung.has(note.path)).map((note) => note.path);
		return {
			notes: input.notes,
			rows: input.notes.filter((note) => !hung.has(note.path)).map((note) => ({ path: note.path })),
			error: missed.length > 0 ? missed.join(", ") : undefined,
		};
	}
	if (input.command === "cancel") {
		return { notes: input.notes, rows: [] };
	}
	if (input.command === "dismiss") {
		return { notes: input.notes, rows: [] };
	}
	if (input.command === "launch") {
		return {
			notes: input.notes,
			rows: [],
			closedTimeIncluded: true,
			reminderShown: true,
			running: true,
			closedAtShown: input.closedAt,
			loggedTimeEditable: true,
		};
	}
	if (!target) {
		return { notes: input.notes, rows: [], error: "The note is missing" };
	}
	if (input.command === "tick") {
		const notes = input.notes.map((note) =>
			note.path === target.path
				? { ...note, reminders: [...note.reminders, { description: "Planned end" }] }
				: note
		);
		return { notes, rows: [] };
	}
	if (input.command === "pause" || input.command === "stop") {
		if (!timerOpen(target)) {
			return { notes: input.notes, rows: [], message: "No timer" };
		}
		return {
			notes: input.notes.map((note) => (note.path === target.path ? closeTimer(note, input.now) : note)),
			rows: [],
		};
	}
	if (input.command === "end") {
		return {
			notes: input.notes.map((note) => (note.path === target.path ? closeTimer(note, input.now) : note)),
			rows: [],
			promptShown: true,
		};
	}
	if (timerOpen(target)) {
		return { notes: input.notes, rows: [], message: "Already running" };
	}
	if (target.hasStatusField && target.status !== undefined && BLOCKED_START.has(target.status)) {
		return {
			notes: input.notes,
			rows: [],
			error: `Cannot start while status is ${target.status}`,
		};
	}
	const notes = input.notes.map((note) => {
		if (note.path !== target.path) {
			return note;
		}
		return {
			...note,
			status: note.hasStatusField ? "active" : note.status,
			timeEntries: [...note.timeEntries, { startTime: input.now }],
		};
	});
	return {
		notes,
		rows: [],
		control: target.hasStatusField ? undefined : "Pause",
	};
}

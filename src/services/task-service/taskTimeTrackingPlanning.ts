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

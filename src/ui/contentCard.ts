import { readContentClass, type ClassField } from "../services/FileClassService";

const BUILT_IN_OPEN_FIELDS = ["status", "priority", "schedule", "due", "parent"];

const DATE_FIELDS = new Set([
	"watchedOn",
	"scheduled",
	"due",
	"completedDate",
	"dateCreated",
	"start",
	"ends",
	"startBy",
	"applied",
	"followUp",
	"expires_estimated",
	"taken_out",
]);

const TRACKING_FIELDS = new Set([
	"timeEstimate",
	"energy",
	"points",
	"reward",
	"frog",
	"recurrence",
	"recurrence_anchor",
	"schedule",
]);

const RELATION_FIELDS = new Set([
	"parent",
	"attachment",
	"gallery",
	"blockedBy",
	"tags",
	"skills",
	"contexts",
	"location",
	"needs",
	"needs_location",
	"covers",
	"steps",
]);

export interface CardSections {
	Dates: string[];
	Tracking: string[];
	Relations: string[];
	Other: string[];
}

export interface BuildContentCardInput {
	className: string;
	classFiles: Record<string, string>;
	frontmatter: Record<string, unknown>;
	alwaysOpenSettings: Record<string, string[]> | null;
	settingsInvalid: boolean;
	loadField?: (name: string) => string;
}

export interface ContentCard {
	fields: string[];
	sections: CardSections;
	open: string[];
	written: boolean;
	statusValues: string[];
	statusLabels: { done: string };
	scheduleStartPopup: string;
	completedDatePopup: string;
	loaded: string[];
	error?: string;
}

export interface ApplyCardEditInput {
	frontmatter: Record<string, unknown>;
	key: string;
	value: unknown;
	write: () => void;
}

export interface ApplyCardEditResult {
	frontmatter: Record<string, unknown>;
	controlValue?: unknown;
	error?: string;
}

function emptySections(): CardSections {
	return { Dates: [], Tracking: [], Relations: [], Other: [] };
}

function sectionFor(field: ClassField): keyof CardSections {
	if (field.type === "Date" || field.type === "DateTime" || DATE_FIELDS.has(field.name)) {
		return "Dates";
	}
	if (TRACKING_FIELDS.has(field.name)) {
		return "Tracking";
	}
	if (field.type === "File" || field.type === "MultiFile" || RELATION_FIELDS.has(field.name)) {
		return "Relations";
	}
	return "Other";
}

function openFields(input: BuildContentCardInput, fields: ClassField[]): string[] | string {
	const noteOpen = input.frontmatter.alwaysOpen;
	if (Array.isArray(noteOpen)) {
		const names = new Set(fields.map((field) => field.name));
		const unknown = noteOpen.find((name) => typeof name !== "string" || !names.has(name));
		if (unknown !== undefined) {
			return `alwaysOpen names a field this class does not have`;
		}
		return noteOpen.map((name) => String(name));
	}
	if (input.settingsInvalid || !input.alwaysOpenSettings?.[input.className]) {
		return [...BUILT_IN_OPEN_FIELDS];
	}
	return [...input.alwaysOpenSettings[input.className]];
}

export function buildContentCard(input: BuildContentCardInput): ContentCard {
	const read = readContentClass(input.className, input.classFiles);
	const base: ContentCard = {
		fields: [],
		sections: emptySections(),
		open: [],
		written: false,
		statusValues: [],
		statusLabels: { done: input.className === "Media" ? "rewatching" : "done" },
		scheduleStartPopup: "calendar",
		completedDatePopup: "calendar",
		loaded: [],
	};
	if (!read.ok) {
		return { ...base, error: read.error };
	}

	const opened = openFields(input, read.fields);
	if (typeof opened === "string") {
		return { ...base, fields: read.fields.map((field) => field.name), error: opened };
	}

	const sections = emptySections();
	const loaded: string[] = [];
	for (const field of read.fields) {
		if (input.loadField?.(field.name) === "hang") {
			return {
				...base,
				fields: read.fields.map((item) => item.name),
				sections,
				open: opened,
				loaded,
				statusValues: read.fields.find((item) => item.name === "status")?.values ?? [],
				error: `The card load did not finish at ${field.name}`,
			};
		}
		sections[sectionFor(field)].push(field.name);
		loaded.push(field.name);
	}

	return {
		...base,
		fields: read.fields.map((field) => field.name),
		sections,
		open: opened,
		statusValues: read.fields.find((field) => field.name === "status")?.values ?? [],
		loaded,
	};
}

export function applyCardEdit(input: ApplyCardEditInput): ApplyCardEditResult {
	const stored = input.frontmatter[input.key];
	try {
		input.write();
	} catch (error) {
		const message = error instanceof Error ? error.message : "The write failed";
		return { frontmatter: input.frontmatter, controlValue: stored, error: message };
	}
	return { frontmatter: { ...input.frontmatter, [input.key]: input.value } };
}

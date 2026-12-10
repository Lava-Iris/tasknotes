export const CONTENT_CLASS_NAMES = [
	"Task",
	"Media",
	"Item",
	"Atomic",
	"Concept",
	"Sourced",
	"Notepad",
	"Person",
	"Project",
	"Goal",
	"Event",
	"Skill",
	"Recipe",
	"Question",
	"Location",
	"Company",
	"Application",
	"Guide",
] as const;

export const NO_CARD_CLASS_NAMES = [
	"Me",
	"Daily Note",
	"Dashboard",
	"Index",
	"Base",
	"Architecture",
	"Workflow",
	"Other",
] as const;

export const BUILT_IN_OPEN_FIELDS = ["status", "priority", "schedule", "due", "parent"] as const;

export const DATE_FIELDS = [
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
] as const;

export const TRACKING_FIELDS = [
	"timeEstimate",
	"energy",
	"points",
	"reward",
	"frog",
	"recurrence",
	"recurrence_anchor",
	"schedule",
] as const;

export const RELATION_FIELDS = [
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
] as const;

type ClassField = {
	name: string;
	type: string;
	values?: string[];
};

export function classMarkdown(
	extendsName: string | null,
	fields: ClassField[],
	filesPaths?: string[] | null
): string {
	const lines = ["---"];
	if (extendsName) {
		lines.push(`extends: ${extendsName}`);
	}
	if (filesPaths === null) {
		lines.push("filesPaths: null");
	} else if (filesPaths) {
		if (filesPaths.length === 0) {
			lines.push("filesPaths: []");
		} else {
			lines.push("filesPaths:");
			for (const folder of filesPaths) {
				lines.push(`  - ${folder}`);
			}
		}
	}
	if (fields.length === 0) {
		lines.push("fields: []");
	} else {
		lines.push("fields:");
	}
	for (const field of fields) {
		lines.push(`  - name: ${field.name}`);
		lines.push(`    type: ${field.type}`);
		if (field.values) {
			lines.push("    options:");
			lines.push("      valuesList:");
			field.values.forEach((value, index) => {
				lines.push(`        "${index + 1}": ${value}`);
			});
		}
	}
	lines.push("---", "");
	return lines.join("\n");
}

export const STATUS_VALUES = [
	"none",
	"todo",
	"active",
	"in-review",
	"done",
	"backburner",
	"archived",
	"expired",
] as const;

export const MIT_GRANT = [
	"Permission is hereby granted, free of charge, to any person obtaining a copy",
	"of this software and associated documentation files (the Software), to deal",
	"in the Software without restriction, including without limitation the rights",
	"to use, copy, modify, merge, publish, distribute, sublicense, and/or sell",
	"copies of the Software.",
	"The above copyright notice and this permission notice shall be included in all",
	"copies or substantial portions of the Software.",
].join("\n");

export const NO_COPY_GRANT = [
	"All rights reserved.",
	"No permission is granted to copy, modify, merge, publish, or distribute this software.",
].join("\n");

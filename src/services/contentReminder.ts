export interface ReminderNote {
	path: string;
	fileClass: string;
	title: string;
	reminders: { description: string }[];
}

export function saveContentReminder(input: {
	note: ReminderNote;
	reminder: { description: string };
	writeFails: boolean;
}): { note: ReminderNote; error?: string } {
	if (input.writeFails) {
		return { note: input.note, error: "Could not store the reminder" };
	}
	return {
		note: {
			...input.note,
			reminders: [...input.note.reminders, { description: input.reminder.description }],
		},
	};
}

export function showContentReminders(
	notes: ReminderNote[]
): { path: string; description: string }[] {
	const shown: { path: string; description: string }[] = [];
	for (const note of notes) {
		for (const reminder of note.reminders) {
			shown.push({ path: note.path, description: reminder.description });
		}
	}
	return shown;
}

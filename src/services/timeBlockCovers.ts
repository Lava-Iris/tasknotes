export function matchCovers<T extends { fileClass: string }>(covers: string[], notes: T[]): T[] {
	return notes.filter((note) => {
		if (covers.includes(note.fileClass)) {
			return true;
		}
		return covers.includes("Task") && (note.fileClass === "Project" || note.fileClass === "Event");
	});
}

import {
	planContentPomodoro,
	saveContentDependency,
} from "../../../src/services/contentTracking";

describe("content tracking", () => {
	it("puts the pomodoro time entry on the content note and leaves another timer open", () => {
		const first = {
			path: "media/Show.md",
			fileClass: "Media",
			timeEntries: [{ startTime: "2026-12-08T09:00:00" }],
		};
		const second = {
			path: "projects/Bridge.md",
			fileClass: "Project",
			timeEntries: [] as { startTime: string; endTime?: string }[],
		};
		const result = planContentPomodoro({
			notes: [first, second],
			targetPath: second.path,
			now: "2026-12-08T10:00:00",
		});
		const started = result.notes.find((item) => item.path === second.path);

		expect(result.notes.find((item) => item.path === first.path)?.timeEntries).toEqual(
			first.timeEntries
		);
		expect(started?.timeEntries.some((entry) => entry.endTime === undefined)).toBe(true);
	});

	it("stores a dependency on blockedBy, including a uid that looks like a command", () => {
		const uid = "Other; rm -rf /";
		const result = saveContentDependency({
			frontmatter: { title: "Keep", blockedBy: [] },
			dependency: { uid, reltype: "FINISHTOSTART" },
		});

		expect(JSON.stringify(result.frontmatter.blockedBy)).toContain(uid);
		expect(result.frontmatter.title).toBe("Keep");
	});
});

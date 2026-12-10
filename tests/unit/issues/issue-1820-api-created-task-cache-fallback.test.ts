import type { App } from "obsidian";
import { App as MockApp, MockObsidian } from "../../helpers/obsidian-runtime";
import { FieldMapper } from "../../../src/services/FieldMapper";
import { DEFAULT_FIELD_MAPPING, DEFAULT_SETTINGS } from "../../../src/settings/defaults";
import { EVENT_TASK_UPDATED, type TaskInfo } from "../../../src/types";
import { TaskManager } from "../../../src/utils/TaskManager";
import { formatFileModifiedTime } from "../../../src/utils/dateUtils";

const createMockApp = (): App => new MockApp() as unknown as App;

const createTask = (overrides: Partial<TaskInfo>): TaskInfo =>
	({
		id: "TaskNotes/Tasks/api-created.md",
		title: "API-created task",
		status: "open",
		priority: "normal",
		path: "TaskNotes/Tasks/api-created.md",
		archived: false,
		tags: ["task"],
		contexts: [],
		projects: [],
		...overrides,
	}) as TaskInfo;

describe("Issue #1820: API-created task cache fallback", () => {
	let app: App;
	let manager: TaskManager;

	beforeEach(() => {
		MockObsidian.reset();
		app = createMockApp();
		manager = new TaskManager(
			app,
			{
				...DEFAULT_SETTINGS,
				taskIdentificationMethod: "tag",
				taskTag: "task",
				excludedFolders: "",
				storeTitleInFilename: false,
			},
			new FieldMapper(DEFAULT_FIELD_MAPPING)
		);
	});

	it("returns a just-written task while Obsidian metadata has not indexed frontmatter yet", async () => {
		const path = "TaskNotes/Tasks/api-created.md";
		MockObsidian.createTestFile(path, "---\ntitle: API-created task\ntags:\n  - task\n---\n");
		app.metadataCache.deleteCache(path);

		manager.updateTaskInfoInCache(path, createTask({ path }));

		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({
			path,
			title: "API-created task",
		});

		const allTasks = await manager.getAllTasks();
		expect(allTasks.map((task) => task.path)).toContain(path);
	});

	it("drops the fallback once native metadata is available", async () => {
		const path = "TaskNotes/Tasks/api-created.md";
		MockObsidian.createTestFile(path, "---\ntitle: API-created task\ntags:\n  - task\n---\n");
		app.metadataCache.deleteCache(path);

		manager.updateTaskInfoInCache(path, createTask({ path, title: "Fallback title" }));
		app.metadataCache.setCache(path, {
			frontmatter: {
				title: "Metadata title",
				status: "open",
				priority: "normal",
				tags: ["task"],
			},
		});

		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({
			path,
			title: "Metadata title",
		});
	});

	it("keeps just-written task data while native metadata is still stale", async () => {
		const path = "TaskNotes/Tasks/api-created.md";
		MockObsidian.createTestFile(
			path,
			"---\ntitle: API-created task\ntags:\n  - task\nscheduled: 2026-05-18\n---\n"
		);
		app.metadataCache.setCache(path, {
			frontmatter: {
				title: "API-created task",
				status: "open",
				priority: "normal",
				tags: ["task"],
				scheduled: "2026-05-18",
			},
		});

		manager.updateTaskInfoInCache(
			path,
			createTask({
				path,
				scheduled: "2026-05-20",
			})
		);

		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({
			path,
			scheduled: "2026-05-20",
		});
	});

	it("keeps just-written task data for synchronous cache reads while native metadata is stale", () => {
		const path = "TaskNotes/Tasks/api-created.md";
		MockObsidian.createTestFile(
			path,
			"---\ntitle: API-created task\ntags:\n  - task\nscheduled: 2026-05-18\n---\n"
		);
		app.metadataCache.setCache(path, {
			frontmatter: {
				title: "API-created task",
				status: "open",
				priority: "normal",
				tags: ["task"],
				scheduled: "2026-05-18",
			},
		});

		manager.updateTaskInfoInCache(
			path,
			createTask({
				path,
				scheduled: "2026-05-20",
			})
		);

		expect(manager.getCachedTaskInfoSync(path)).toMatchObject({
			path,
			scheduled: "2026-05-20",
		});
	});

	it("does not drop just-written task data when a stale metadata change event arrives", async () => {
		jest.useFakeTimers();
		try {
			const path = "TaskNotes/Tasks/api-created.md";
			MockObsidian.createTestFile(
				path,
				"---\ntitle: API-created task\ntags:\n  - task\nscheduled: 2026-05-20T10:00\n---\n"
			);
			app.metadataCache.setCache(path, {
				frontmatter: {
					title: "API-created task",
					status: "open",
					priority: "normal",
					tags: ["task"],
					scheduled: "2026-05-18",
				},
			});
			manager.initialize();
			const updates: TaskInfo[] = [];
			manager.on(EVENT_TASK_UPDATED, (payload: { updatedTask?: TaskInfo }) => {
				if (payload.updatedTask) {
					updates.push(payload.updatedTask);
				}
			});

			manager.updateTaskInfoInCache(
				path,
				createTask({
					path,
					scheduled: "2026-05-20T10:00",
				})
			);

			app.metadataCache.setCache(path, {
				frontmatter: {
					title: "API-created task",
					status: "open",
					priority: "normal",
					tags: ["task"],
					scheduled: "2026-05-18",
				},
			});
			jest.advanceTimersByTime(300);
			await Promise.resolve();

			await expect(manager.getTaskInfo(path)).resolves.toMatchObject({
				path,
				scheduled: "2026-05-20T10:00",
			});
			expect(updates[updates.length - 1]).toMatchObject({
				path,
				scheduled: "2026-05-20T10:00",
			});
		} finally {
			jest.useRealTimers();
		}
	});

	it("reports the file modification time as dateModified instead of a written timestamp", async () => {
		const path = "TaskNotes/Tasks/api-created.md";
		const file = MockObsidian.createTestFile(
			path,
			"---\ntitle: API-created task\ntags:\n  - task\ndateModified: 2020-01-01T00:00:00.000Z\n---\n"
		);
		app.metadataCache.setCache(path, {
			frontmatter: {
				title: "API-created task",
				status: "open",
				priority: "normal",
				tags: ["task"],
				dateModified: "2020-01-01T00:00:00.000Z",
			},
		});
		const expected = formatFileModifiedTime(file.stat.mtime);

		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({ dateModified: expected });

		manager.updateTaskInfoInCache(
			path,
			createTask({ path, scheduled: "2026-05-20", dateModified: "1999-01-01T00:00:00.000Z" })
		);
		expect(manager.getCachedTaskInfoSync(path)).toMatchObject({
			scheduled: "2026-05-20",
			dateModified: expected,
		});
	});

	it("uses native metadata once it carries the just-written fields", async () => {
		const path = "TaskNotes/Tasks/api-created.md";
		MockObsidian.createTestFile(path, "---\ntitle: API-created task\ntags:\n  - task\n---\n");
		const staleFrontmatter = {
			title: "API-created task",
			status: "open",
			priority: "normal",
			tags: ["task"],
			scheduled: "2026-05-18",
		};
		app.metadataCache.setCache(path, { frontmatter: staleFrontmatter });

		manager.updateTaskInfoInCache(path, createTask({ path, scheduled: "2026-05-20" }));
		app.metadataCache.setCache(path, {
			frontmatter: { ...staleFrontmatter, scheduled: "2026-05-20" },
		});
		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({ scheduled: "2026-05-20" });

		// The pending copy is gone: a later metadata value is read directly.
		app.metadataCache.setCache(path, {
			frontmatter: { ...staleFrontmatter, scheduled: "2026-05-22" },
		});
		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({ scheduled: "2026-05-22" });
	});

	it("uses native metadata after the file changes again following the write", async () => {
		const path = "TaskNotes/Tasks/api-created.md";
		const file = MockObsidian.createTestFile(
			path,
			"---\ntitle: API-created task\ntags:\n  - task\n---\n"
		);
		const frontmatter = {
			title: "API-created task",
			status: "open",
			priority: "normal",
			tags: ["task"],
			scheduled: "2026-05-18",
		};
		app.metadataCache.setCache(path, { frontmatter });

		manager.updateTaskInfoInCache(path, createTask({ path, scheduled: "2026-05-20" }));
		file.stat.mtime += 1000;
		app.metadataCache.setCache(path, { frontmatter: { ...frontmatter, scheduled: "2026-05-25" } });

		await expect(manager.getTaskInfo(path)).resolves.toMatchObject({ scheduled: "2026-05-25" });
	});
});

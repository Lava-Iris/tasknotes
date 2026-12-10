# Tests

Contract for the vault item cards work. Each entry is one test. The entry point is the function the test calls. Open items in [requirements.md](requirements.md) are not given tests.

There is no request budget in the requirements, so there is no rate-limit test.

## Read a content class and its extends chain

Entry point: `readContentClass` in `src/services/FileClassService.ts`. Tests: `tests/unit/services/FileClassService.test.ts`.

- `lists Task fields and then Project fields when Project extends Task` — Project extends Task, fields stay in that order.
- `says <class> has no card and returns no fields` — Me, Daily Note, Dashboard, Index, Base, Architecture, Workflow, any other name, and an empty name.
- `returns an error and no fields for a missing class file` — missing class file.
- `returns an error and no fields for an extends cycle` — extends cycle.
- `treats an extends path as a class name and does not return fields from outside the class map` — injection. An `extends` value with `..` is not a path read.

## Create a content note from its class template

Entry point: `createContentNote` in `src/services/contentNoteCreate.ts`. Tests: `tests/unit/services/contentNoteCreate.test.ts`.

- `writes the title as the filename, sets fileClass and field values, and opens the card` — class, title, fields, and folder.
- `uses _templates/6. Project.md and keeps the title as the filename` — Project.
- `asks for a folder and writes nothing for <case>` — Skill, Sourced, several `filesPaths`, null `filesPaths`, empty `filesPaths`.
- `shows an error and writes nothing for <case>` — empty title, title empty after trimming, `/`, `\`, `..`, missing folder, existing path.
- `shows an error and leaves no file for no matching template` — no matching template.
- `shows an error and leaves no file for a Templater failure` — Templater failure.
- `removes a file and shows an error when the write fails after the file was started` — write fails after a file was started.
- `stores a title that looks like a command as the filename` — injection. The title is data.

## Show an editable card on a content note

Entry points: `buildContentCard` and `applyCardEdit` in `src/ui/contentCard.ts`. Tests: `tests/unit/ui/contentCard.test.ts`.

- `lists Task fields and then Project fields` — Project extends Task.
- `puts an unnamed date, timeEstimate, a file, and other text in their sections and keeps the built-in fields open` — Dates, Tracking, Relations, Other, and the built-in open fields.
- `puts Date, DateTime, and the named date keys under Dates` — date section.
- `puts the tracking keys under Tracking` — tracking section.
- `puts file fields and the relation keys under Relations` — relations section.
- `opens the built-in fields when per-class settings are missing settings` — missing per-class settings.
- `opens the built-in fields when per-class settings are invalid settings` — invalid per-class settings.
- `opens the per-class settings list when the note has no alwaysOpen list` — settings list.
- `replaces the class list with the note alwaysOpen list` — note `alwaysOpen`.
- `shows an error and writes nothing when alwaysOpen names a field the class does not have` — unknown `alwaysOpen` name.
- `writes only <key> when that control changes` — select, date, date-time, checkbox, text, number, multi, and file. One row stores a markup string as the text value.
- `labels Media done as rewatching` — Media `done`.
- `offers the class's own status values` — class status list.
- `opens schedule start with the same calendar popup as the completed date` — schedule start popup.
- `restores the stored value and leaves the key unchanged when the write fails` — failed write.
- `shows an error and writes nothing for a class outside the content list` — class outside the list. The error says this class has no card.
- `shows an error and writes nothing for a missing class file` — missing class file.
- `shows an error and writes nothing for an extends cycle` — extends cycle.
- `shows the fields already loaded and an error when a card load does not finish` — card load does not finish.
- `gives a timeblock note the same card as its class` — `type: timeblock`.

## Derive schedule blocks for a note

Entry points: `deriveSchedule` and `applyScheduleWrite` in `src/services/scheduleBlocks.ts`. Tests: `tests/unit/services/scheduleBlocks.test.ts`.

- `uses the class default start when a block has no start` — class default.
- `uses 6:00 local on the due date when a block has no start and no class default` — 6:00 local. The clock when `due` is missing is open and is not tested.
- `sets hours to timeEstimate / 60 when hours are missing` — missing hours.
- `sets hours to timeEstimate / 60 when hours are zero` — zero hours.
- `sets hours to timeEstimate / 60 when hours are negative` — negative hours.
- `uses 1 hour and clears a missing timeEstimate` — missing `timeEstimate`.
- `uses 1 hour and clears a not a number of minutes timeEstimate` — non-numeric `timeEstimate`.
- `ends a block at start plus hours in local time` — block end.
- `sets scheduled to the start of the earliest block that has not ended` — `scheduled`.
- `hides unfinished blocks while status is done, keeps past blocks, and keeps an edited block hidden` — status `done`.
- `shows a block that has not ended once status leaves done` — status leaves `done`.
- `makes a visible block its own calendar entry and does not start a timer` — calendar entry.
- `leaves the stored schedule unchanged when a value cannot be stored` — value that cannot be stored.

## Compute skip cost and completion reward

Entry point: `skipReward` in `src/services/skipReward.ts`. Tests: `tests/unit/services/skipReward.test.ts`.

- `prices a <priority> skip at skip count <n> as <minutes> minutes` — one skip, and a second skip of the same priority, for high, medium, low, and none.
- `refuses a <priority> skip when the count is already <cap> and writes nothing` — caps high 2, medium 4, low 6, none 8.
- `refuses a skip when the task is urgent and writes nothing` — urgent.
- `refuses a skip when the task is compulsory and writes nothing` — `compulsory: true`.
- `moves none up to low when a skip is accepted after two skips, and only one step` — bump. High is not in this test: two high skips is already the cap, so that request is the refuse test.
- `moves low up to medium when a skip is accepted after two skips, and only one step` — bump.
- `moves medium up to high when a skip is accepted after two skips, and only one step` — bump. The result is one step, so medium does not jump past high.
- `does not mark the note done when a skip is accepted` — a skipped note is not done.
- `maps <minutes> minutes to <points> story points` — under 30, 30, 60, 120, 240, and longer.
- `multiplies story points by priority, energy, and frog, and ignores a stored points value` — reward formula. A frog multiplies by 1.5. A missing frog is open and is not tested.
- `uses the priority after skip bumps as the reward multiplier` — bumped priority.
- `multiplies a missing energy by 1` — missing energy.

## Set shared status and priority on the class files

Tests read `_file_classes` in `tests/unit/services/contentClassFiles.test.ts`. The suite skips when that directory is not next to the plugin.

- `includes learning in the Task type values` — Task `learning`.
- `gives Media the priority values none, low, medium, high, and urgent` — Media priority.
- `keeps Company priority at low, medium, and high` — Company priority.
- `gives <file> the shared status values` — Media, Item, Application, Goal, Company, and Question.
- `does not change a note that stores another status when the class files are read` — reading the class files does not rewrite a note.

## Rewrite known date and status keys

Entry points: `migrateNote` and `migrateVault` in `src/services/noteMigration.ts`. Tests: `tests/unit/services/noteMigration.test.ts`.

- `copies deadline to due and removes it when due is missing` — Application `deadline`.
- `copies expires to due and removes it when due is missing` — Item `expires`.
- `keeps a different due, removes deadline, and reports the note` — differing `deadline`.
- `keeps a different due, removes expires, and reports the note` — differing `expires`.
- `keeps the same due, removes deadline, and does not report the note` — same `deadline`.
- `keeps the same due, removes expires, and does not report the note` — same `expires`.
- `keeps applied`, `keeps followUp`, `keeps expires_estimated`, `keeps taken_out` — those keys stay.
- `rewrites status <from> to <to>` — the status map.
- `leaves status <value> as stored` — any other status text, including a query-shaped string, an empty string, and null.
- `rewrites priority normal to medium` — `normal`.
- `leaves a note unchanged when it already matches the map` — running again.
- `reports a failed write and continues with the next note` — failed write.
- `leaves each note in its current folder` — no file move.

## Run a timer until the user stops it

Entry point: `planNoteTimer` in `src/services/task-service/taskTimeTrackingPlanning.ts`. Tests: `tests/unit/services/noteTimer.test.ts`.

- `keeps the first timer open and sets the second note to active` — start on a second note.
- `starts a timer without writing status and shows Pause when the class has no status` — class with no status.
- `starts a timer and leaves status active when status is already active` — status already active.
- `returns Already running and writes nothing when a timer is already open` — already running.
- `shows an error and writes nothing when status is done` — `done`.
- `shows an error and writes nothing when status is expired` — `expired`.
- `shows an error and writes nothing when status is archived` — `archived`.
- `shows an error and writes nothing when status is backburner` — `backburner`.
- `pause closes the open timer and leaves status unchanged` — Pause.
- `stop closes the open timer and leaves status unchanged` — Stop.
- `returns No timer and writes nothing when Pause or Stop has no open timer` — no open timer.
- `stores a reminder and leaves the timer open when the planned end arrives` — planned end.
- `stops the timer, leaves status unchanged, and shows a prompt when End runs` — End.
- `leaves the timer stopped and the status unchanged when the end prompt is dismissed` — dismiss.
- `keeps the time entry open, includes the closed time, shows the reminder, and keeps the timer running on launch` — Obsidian was closed.
- `shows the moment Obsidian closed and lets the logged time be edited` — the closed moment is shown. Where it is stored is open and is not named.
- `writes nothing when a compulsory note is cancelled` — `compulsory: true`.
- `shows the rows already built and an error when a live-list note does not finish` — live list.

## Show the current routine step

Entry point: `currentRoutineStep` in `src/services/routineStep.ts`. Tests: `tests/unit/services/routineStep.test.ts`.

- `selects the second step when the first is done and the second is not` — first unfinished step.
- `shows a broken link and still reaches the later real step` — broken link.
- `does not write a broken link as done` — a broken link is not written done.
- `shows a step with no status when no earlier real step is unfinished` — no status. What a tick writes is open and is not tested.
- `shows the routine complete and has no current step when every real step is done` — every step done.

## Prompt for notes that expire on due

Entry points: `listExpiresOnDue` and `answerExpiresOnDue` in `src/services/expiresOnDue.ts`. Tests: `tests/unit/services/expiresOnDue.test.ts`.

- `lists a note whose due has passed and whose status is still open` — the launch list.
- `does not list or write a note that is done` — `done`.
- `does not list or write a note that is expired` — `expired`.
- `does not list or write a note that is archived` — `archived`.
- `does not list or write a note that is a class with no status` — class with no status.
- `skips a note whose due is empty (null)` — null `due`.
- `skips a note whose due is empty ("")` — empty `due`.
- `writes a time onto a date-only due when the note is listed` — date-only `due`. The clock is open, so the test only requires a time.
- `sets done and stops an open timer when the answer is yes` — Yes.
- `sets expired when the answer is no` — No.
- `lists the same unanswered notes on the next launch` — dismissed list.
- `leaves the note unchanged and reports the failure when the answer cannot be saved` — failed write.
- `reports a note that does not finish and does not block the card` — scan skip.

## Complete a time-block occurrence from a matching time entry

Entry point: `checkTimeBlockOccurrence` in `src/services/timeBlockOccurrence.ts`. Tests: `tests/unit/services/timeBlockOccurrence.test.ts`.

- `stores the occurrence complete and leaves the next occurrence` — a covered time entry starts during the window.
- `leaves the occurrence incomplete when no time entry starts during the window` — no such entry.
- `runs the check on the next launch when Obsidian was closed through the end of the window` — next launch.
- `reports a note that does not finish and still completes from a note that did` — a note that does not finish.

## List notes when a time block starts

Entry points: `onScheduledStart`, `buildTimeBlockList`, and `onOtherBlockScheduled` in `src/services/timeBlockSuggestion.ts`. Tests: `tests/unit/services/timeBlockSuggestion.test.ts`.

- `does not start a timer when the scheduled start arrives and the user has not started the block` — scheduled start.
- `includes covered notes and excludes done, expired, archived, and backburner` — covered notes.
- `sorts a due and priority tie as active, then in-review, then todo` — suggestion sort for those three statuses. Other sort keys are open and are not tested.
- `returns an empty list and keeps the block running when nothing is covered` — no covered note.
- `keeps the current timer open when another block's scheduled start arrives` — another block's start.
- `shows the rows already built and an error when a note does not finish` — list build.

## Match notes a time block covers

Entry point: `matchCovers` in `src/services/timeBlockCovers.ts`. Tests: `tests/unit/services/timeBlockCovers.test.ts`.

- `matches Media notes and does not match a Task note` — `covers: [Media]`.
- `matches Task, Project, and Event notes when covers is Task` — `covers: [Task]`.
- `returns an empty list when no note has a covered class` — no covered note. An unknown `covers` token is open and is not tested.

## Store a reminder on any content note

Entry points: `saveContentReminder` and `showContentReminders` in `src/services/contentReminder.ts`. Tests: `tests/unit/services/contentReminder.test.ts`.

- `stores a reminder, including a description that looks like markup, on the note` — save. The description is data.
- `shows a reminder stored on a content-class note` — the plugin shows it.
- `leaves the note unchanged and shows an error when the reminder write fails` — failed write.

## Use recurrence, pomodoro, and dependencies on any content class

- `stores a recurring completion on a content-class note` — `buildRecurringTaskCompletePlan` in `tests/unit/services/taskRecurringPlanning.test.ts`. The existing completion path.
- `puts the pomodoro time entry on the content note and leaves another timer open` — `planContentPomodoro` in `src/services/contentTracking.ts`. Tests: `tests/unit/services/contentTracking.test.ts`.
- `stores a dependency on blockedBy, including a uid that looks like a command` — `saveContentDependency` in the same module. The uid is data.

## Apply app limits from the vault

Entry points: `openingApp`, `requestRest`, and `applySkipToBalance` in `src/services/appLimits.ts`. Tests: `tests/unit/services/appLimits.test.ts`.

- `keeps TikTok closed and shows the reason while an urgent note is open` — TikTok.
- `keeps Instagram closed and shows the reason while an urgent note is open` — Instagram.
- `keeps game closed and shows the reason while an urgent note is open` — a game.
- `keeps an app closed when it was opened less than four hours ago` — four-hour cap.
- `checks a vault-reading device at the open attempt and again within 10 minutes` — a device that can read the vault.
- `keeps the last urgent state when the device cannot read the vault` — a device that cannot read the vault.
- `does not close an app on a phone that is off` — the server does not close an app.
- `allows the first 30-minute rest of the day` — no 30-minute rest yet.
- `allows a second 30-minute rest at least two hours later` — two hours later.
- `refuses a second 30-minute rest sooner than two hours` — sooner than two hours.
- `refuses a third 30-minute rest` — two already used.
- `allows a 5-minute rest when the current hour has none` — no 5-minute rest this hour.
- `refuses another 5-minute rest in the same hour` — one already used this hour.
- `decreases the rest balance by the skip cost when the balance covers it` — an accepted skip the balance can pay. A balance that cannot pay is open and is not tested.

## Write the same start and stop when the phone is off

Entry points: `applyNoteWrite` and `scanVault` in `homeserver_services/vault-day/src/applyNoteWrite.ts`. Tests: `vault-day/test/applyNoteWrite.test.ts`. The widget test is `tests/unit/services/taskerWidgetViews.test.ts` and reads `0_Home/tasker.xml` when that file is present.

- `a server start writes an open time entry and status active` — server start. The title is kept as data.
- `a server stop closes the timer and leaves status unchanged` — server stop.
- `a failed server write leaves the note unchanged and reports the failure` — failed write.
- `the server scan applies the expiresOnDue check and the time-block occurrence check` — server scan.
- `the server scan reports a note that does not finish` — a note that does not finish.
- `a phone start and stop write the same note as the server` — Tasker writes that same note.
- `keeps the existing widget scene and its control` — the Tasker widget scene `Test` and its `In shorts` control stay.

## Fold TaskNotes Workflows into the fork when the license allows

Entry point: `foldWorkflows` in `src/services/workflowFold.ts`. Tests: `tests/unit/services/workflowFold.test.ts`.

- `copies the source and puts the license file in the same directory` — a license with a copy grant. The real upstream license is MIT.
- `copies nothing and stops for a decision when the license does not allow the fold` — a license with no copy grant. The installed plugin stays enabled.
- `disables the installed tasknotes-workflows plugin when the fold finishes` — the separate plugin is disabled.
- `keeps workflow paths and accepts every content class` — existing workflow paths, and any content class.

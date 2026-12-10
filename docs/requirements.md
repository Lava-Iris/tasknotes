# Requirements

The vault is the only store. A content note is a markdown file, and every runner reads and writes that file. The Obsidian plugin shows the card and creates notes. Tasker runs the live day on the phone. The home server, Home Assistant, and another NFC reader run that same day when the phone is off. Another device starts, stops, and edits a note by writing the same file.

The Obsidian calendar, kanban, agenda, and Running section are unchanged in this work. A website that repeats the Tasker views, and syncing Tasker profiles between devices, are later work. Omnisearch stays as it is. Catching the vault sync up, with FolderSync as the backup when live sync is overwhelmed, is a separate task.

Each requirement below names its inputs, outputs, errors, and speed.

## Content card

**Inputs.** The note's `fileClass`, that class file and its `extends` chain, the note's frontmatter, and the plugin's per-class always-open settings.

**Outputs.** A card for Task, Media, Item, Atomic, Concept, Sourced, Notepad, Person, Project, Goal, Event, Skill, Recipe, Question, Location, Company, Application, and Guide. The card lists that class's fields, including fields inherited through `extends`. Me is a tag and a parent, not a file class. Status uses that class's own values. Media, Item, Application, Goal, Company, and Question use `none`, `todo`, `active`, `in-review`, `done`, `backburner`, `archived`, and `expired`. Media `done` is labeled "rewatching" on the card.

Always open: status, priority, the next schedule block, due, and parent. A missing or invalid per-class setting uses that same list. A note's `alwaysOpen` list replaces the class list. A Date or DateTime field, and `scheduled`, `due`, `completedDate`, `dateCreated`, `start`, `ends`, `startBy`, `applied`, `followUp`, `expires_estimated`, and `taken_out`, go in Dates. `timeEstimate`, `energy`, `points`, `reward`, `frog`, `recurrence`, `recurrence_anchor`, and `schedule` go in Tracking. `parent`, file, MultiFile, `blockedBy`, `tags`, `skills`, `contexts`, `location`, `needs`, `needs_location`, `covers`, and `steps` go in Relations. Any other field goes in Other. Always-open fields stay open. Every field edits in place, including DateTime, Boolean, Multi, and MultiFile. A change writes that frontmatter key. Schedule start uses the same calendar popup as the completed date.

**Errors.** A class outside the list shows an error that this class has no card, and nothing is written. A missing class file, an `extends` cycle, or an `alwaysOpen` name the class does not have shows an error and nothing is written. A failed write puts the control back, shows an error, and leaves the key unchanged.

**Speed.** Opening a card stays as fast as today's task card. Past that, the card shows what loaded and an error.

## Create

**Inputs.** A class, a title, and a folder when the class has several `filesPaths` or `filesPaths` is null or empty. Skill and Sourced have no default folder.

**Outputs.** The title is the filename. The note's body is that class's template, run with Templater, including the template's own prompts. The title already entered stays the filename. The template is the `_templates` file whose `fileClass` matches. Project uses `_templates/6. Project.md`. The new note opens with the card.

**Errors.** An empty title, a title empty after trimming, a title containing `/`, `\`, or `..`, a missing folder, or that exact path already existing shows an error and writes nothing. No matching template, or a Templater failure, shows an error and writes nothing.

**Speed.** One new note stays as fast as the current create-task command. A failed write leaves no file and shows an error.

## Timers

**Inputs.** The note, its status, and whether that note has an open time entry.

**Outputs.** Several notes can be active, and several timers can run. Starting one does not stop the others. Start sets status to `active` and starts the timer. On a class with no status, Start only starts the timer, and the control becomes Pause while that timer is open. Start while status is already `active` and no timer is open starts the timer and leaves the status. Pause and Stop only stop the timer and leave status unchanged.

Every timer, including a time block, keeps going until the user stops it. The planned end raises a reminder and does not stop the timer. The main End button stops the timer and leaves status unchanged, then shows the prompt. Dismissing the prompt leaves the timer stopped and the status unchanged.

If Obsidian was closed, the time entry stays open and includes the closed time. On the next launch the reminder is shown and the timer is still running. The moment Obsidian closed is shown, and the logged time can be edited.

A necessary task is `compulsory: true`. The tag is not used. A necessary task can be pushed and cannot be cancelled.

**Errors.** Start while a timer is already open shows "Already running" and writes nothing. Start while status is `done`, `expired`, `archived`, or `backburner` shows an error and writes nothing. Pause or Stop with no open timer shows "No timer" and writes nothing.

**Speed.** Refreshing the live list stays as fast as today's task list. Past that, it shows the rows already built and an error.

## Schedule blocks

**Inputs.** A note's `schedule` list of `start` and `hours`, its `due`, its `timeEstimate`, its status, and the class's default start time.

**Outputs.** A missing start becomes the class default from plugin settings, or 6:00 local on the note's due date. Hours that are missing, zero, or negative become `timeEstimate / 60`, or 1 hour. A `timeEstimate` that is not a number of minutes is cleared, and the new block gets 1 hour. A block ends at `start + hours` in local time. `scheduled` is the start of the earliest block that has not ended. Status `done` hides every block that has not ended. Editing a hidden block leaves it hidden until status leaves `done`. Past blocks stay. Each block is its own calendar entry for the runners that show a calendar. A scheduled time does not start a timer.

**Errors.** A value that cannot be stored follows the card's failed-write rule: the control returns to the stored value, an error is shown, and the key is unchanged.

**Speed.** Painting a calendar stays as fast as today's calendar. Past that, it shows what loaded and an error. This work does not change the Obsidian calendar view.

## Shared tracking

**Inputs.** Any content-class note.

**Outputs.** Recurrence, pomodoro, dependencies, calendar dragging, time tracking, and reminders work on every content class. Reminders are stored on the note. Tasker reads that note for the other devices. The plugin shows the reminder.

**Errors.** A failed reminder write leaves the note unchanged and shows an error.

**Speed.** The same bound as the card.

## Status, priority, and migration

**Inputs.** One command over the notes in the vault.

**Outputs.** Task gains `learning` as a type. Media gains `priority` values `none`, `low`, `medium`, `high`, and `urgent`. Company priority stays `low`, `medium`, and `high`. Every `normal` priority becomes `medium`. Application `deadline` and Item `expires` become `due`. `applied`, `followUp`, `expires_estimated`, and `taken_out` stay. The status map is `dropped` to `archived`, `paused` to `backburner`, `to review` to `in-review`, `to-apply` to `todo`, `interview`, `test`, and `interviewed` to `active`, `withdrawn` and `ghosted` to `archived`, and `applied`, `offered`, and `rejected` to `done`. Any other status text stays as stored. No file moves. Running the command again changes nothing once the notes match.

**Errors.** If `due` is already set, it stays, the other key is removed, and the command reports the note when the two values differed. A failed write is reported and the command continues.

**Speed.** A failed write does not stop the command. A time limit for the whole vault is open.

## Expire on due

**Inputs.** On launch, every note whose class has `status`, whose `expiresOnDue` flag is set, whose `due` has passed, and whose status is not `done`, `expired`, or `archived`.

**Outputs.** One list of those notes. A date-only `due` gets a time written on it, at the end of that local day. Yes sets `done` and stops an open timer. No sets `expired`. Dismissing asks again next launch. An empty `due` skips that note. `expiresOnDue` is not added to a class that has no status.

**Errors.** A failed write is reported and that note is left unchanged. The launch scan skips a note that does not finish and reports its path.

**Speed.** The launch scan uses that skip. It does not block the card.

## Time blocks

**Inputs.** A recurring note with `type: timeblock` and `covers`.

**Outputs.** Its scheduled time does not start it. Starting it shows every matching note in the suggestion sort. `covers: [Media]` selects Media notes. `covers: [Task]` also matches Project and Event. No match shows an empty list, and the block stays running until the user ends it. The block is its own content card. A reminder fires when another block was scheduled to start, and the current block keeps going until the user says otherwise. When the user finishes a block, the day shows the blocks still left, including ones postponed or ignored. Sleep is that next block once the day's other blocks are done or skipped, and its scheduled time does not start it.

The occurrence is stored complete, the same way a recurring instance is stored, when any matching note has a time entry that starts during that window. No such entry by the end of the window leaves it incomplete. If Obsidian was closed, the check runs on next launch.

Suggestion order is due, then priority, then status `active`, then `in-review`, then `todo`, then dependency order, then the parent. `done`, `expired`, `archived`, and `backburner` are hidden from the suggestion.

**Errors.** A failed write leaves the note unchanged and shows an error.

**Speed.** The suggestion list stays as fast as today's task list. Past that, it shows the rows already built and an error.

## Routines

**Inputs.** A note with `type: routine` and an ordered `steps` list. A step is a Task, Project, or Event.

**Outputs.** The card shows the first step that is not `done`. A broken link is shown, and the card keeps looking for the next real step. A step with no status is shown that way, and it can be ticked off. When every step is `done`, the card shows the routine as complete and has no current step.

**Errors.** A broken link is shown and is not written as done.

**Speed.** The same bound as the card.

## Skip, rest, and reward

**Inputs.** A task or block the user skips or completes, its `compulsory` field, its priority, its energy, its frog, and its duration.

**Outputs.** Skipping spends rest. The cost depends on priority and does not rise further on each skip. A high task can be skipped twice, a medium task four times, a low task six times, and a none task eight times. An urgent task cannot be skipped. The cap is per task. Every two skips, that task moves up one priority step and stops at urgent. One skip costs 30 minutes at high, 15 at medium, and 5 at low or none. A skipped task is not marked done. Untagged is not the signal: `compulsory: true` cannot be skipped or cancelled, and it can be pushed.

The completion reward is story points × priority × energy × frog. Priority multiplies by none 1, low 1.25, medium 1.5, high 2, urgent 2.5. Energy multiplies by low 1, medium 1.5, high 2, and a missing energy by 1. A frog multiplies by 1.5. The `points` field is not an input. The reward uses the priority after skip bumps. Minutes map to story points by the highest reached threshold: under 30 is 1, 30 is 2, 60 is 3, 120 is 5, 240 is 8, and longer is 13.

Rest is 30 minutes twice a day, usable any time with at least two hours between those rests, plus 5 minutes every hour. A watchlist item starts only during lunch or dinner, a task tagged `backgroundable`, or travel. Lunch and dinner stay at one hour unless they are tagged `social`, and the card shows an error if one would run longer. The tag `travel` marks travelling. The tag `backgroundable` marks a task that can run with the watchlist.

**Errors.** A refused skip writes nothing. The cases that refuse a skip are compulsory, urgent, and a used-up cap.

**Speed.** A skip or a reward write is one note write, with the card's failed-write rule.

## App limits

**Inputs.** The open notes in the vault, and which app the user is opening.

**Outputs.** The rest rules above are the limits. TikTok, Instagram, and games also stay closed while any task with `priority: urgent` is open. The hourly 5-minute sessions rotate: two of those sessions are not spent on the same app. The four-hour cap still applies. Limits run on the device that has the apps. The server does not close an app on a phone that is off.

**Errors.** When a limit blocks an open, the app stays closed and the device shows the reason.

**Speed.** A device that can read the vault checks on demand and again within 10 minutes. A device that cannot read the vault keeps the last urgent state it showed.

## Live day without the phone

**Inputs.** The same note files, an NFC read from a reader that is not the phone, and a start or stop from another device.

**Outputs.** Start, stop, reminders, and the day's flow keep working through the home server and Home Assistant. A change made on another device is a write to the note. Tasker on the phone does the same writes when the phone is the device in use. The Tasker widget keeps its views.

**Errors.** A failed write is reported and the note stays unchanged. A note that does not finish is skipped and its path is reported.

**Speed.** The same bound as the launch scan.

## Workflows

**Inputs.** The TaskNotes Workflows source and its license, and the workflow notes already in the vault.

**Outputs.** Existing workflow notes keep their paths and can target any content class. The separate installed workflows plugin is disabled. The source is folded into this fork when the license allows it, and the license stays with that source.

**Errors.** If the license does not allow folding the source, the work stops and asks.

**Speed.** No extra cost on opening a card.

## Open

These are not decided. Nothing in the build fills them in.

- The filename stored when a title has leading or trailing spaces, and whether the folder control only offers existing vault folders.
- Which class, tag, and parent replace notes whose `fileClass` is Me.
- When schedule defaults are written, and the clock time used when `due` is missing.
- Whether a `done` note is placed by `scheduled` as well as by its past blocks.
- Which block the always-open schedule control shows.
- Whether each expire-on-due row is answered on its own, when a date-only `due` gains its time, and whether the end of the day is 23:59 or the next midnight.
- Due direction, where a missing due sorts, what dependency order does, and where a status other than `active`, `in-review`, and `todo` sorts.
- Where the Obsidian-closed moment is stored, and which control edits the logged time.
- Which other timer stops when a time block stops.
- The actions on the end prompt, what extend writes, and what postpone and ignore write.
- Where the skip count and the rest balance are stored, what happens when rest cannot pay the cost, which notes can be skipped, and what a priority bump does when the class has no next value.
- Which minutes become story points, what a missing frog multiplies by, when `reward` is written, and whether completion adds rest.
- How a watchlist item, lunch, dinner, and sleep are recognized.
- Whether the suggestion list hides a note that already has an open timer, and what an unknown `covers` token does.
- What an ignored reminder stores, and what reschedule writes.
- How the two hourly sessions on one app are counted: the next session, or the whole day.
- What ticking a statusless routine step writes.
- Whether a refused skip shows an error or hides the control.
- The time limit for the migration command.

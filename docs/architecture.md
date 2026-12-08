# Architecture

This is the shape that satisfies [the requirements](requirements.md). The vault files are the interface. No runner keeps a second copy of the task.

## Components

```mermaid
flowchart LR
    VAULT[Vault notes]
    CARD[Obsidian card and create]
    TASKER[Tasker on the phone]
    SERVER[Home server and Home Assistant]
    NFC[Other NFC reader]
    CARD --> VAULT
    TASKER --> VAULT
    SERVER --> VAULT
    NFC --> SERVER
```

- **Vault.** Markdown notes and `_file_classes` are the only store. Frontmatter holds status, schedule, timers, reminders, and the compulsory flag.
- **Obsidian plugin.** The Lava-Iris TaskNotes fork. It draws the card from the file class, including `extends`, and it creates a note by running that class's template. It writes one frontmatter key when a control changes. It runs the migration command and the launch list for `expiresOnDue`. It does not own the live day, and it does not change the calendar, kanban, agenda, or Running section.
- **Tasker.** Runs the live day while the phone is the device in use: start, stop, reminders, the suggestion list, the widget, NFC on the phone, and the app limits. It reads and writes the same notes.
- **Home server and Home Assistant.** Run that same day when the phone is off. Another device starts, stops, and edits a task by writing the note. Home Assistant carries the home state the phone already uses for sleep and presence.
- **Other NFC reader.** A read reaches the server, and the server writes the note Tasker would have written.

The website, and syncing Tasker profiles between devices, are outside this shape.

## Data flow

A card edit, a create, a timer start, a timer stop, a skip, and an NFC read all end as a write to one note. The other runners see it because they read the vault, including through the existing live sync. Nothing in this design adds a database beside the notes.

The plugin's launch scan and the server's scan do the same jobs: `expiresOnDue`, and whether a time-block occurrence completed. Each skips a note that does not finish and reports its path.

App limits stay on the device that has the apps. The server can record that an urgent task is open. It does not close an app on a phone that is off.

## What the plugin changes

The fork's content-note behavior is pure functions. `readContentClass` reads a class and its `extends` chain. `buildContentCard` and `applyCardEdit` are the card. `createContentNote` writes a note from the class template. `migrateNote` and `migrateVault` rewrite known date and status keys. `planNoteTimer` keeps one open time entry per note, and a planned end stores a reminder on the note. `listExpiresOnDue` and `answerExpiresOnDue` are the launch list. Schedule blocks, skip cost, routines, time-block covers, occurrence completion, reminders, pomodoro, dependencies, and app limits live in `src/services`. The home server writes the same start, stop, expiry check, and time-block check through `applyNoteWrite` and `scanVault`. `foldWorkflows` copies the workflows source into `src/services/workflows` when the license grants copying, and leaves the installed plugin enabled when it does not.

Workflow notes keep their paths. A folded source keeps its license file beside the copied source.

## Open

The requirements list the choices that are still open. The field names for a skip count, a rest balance, an ignored reminder, and the Obsidian-closed moment are among them. This design does not pick those names, and it does not pick the protocol the other NFC reader uses to reach the server.

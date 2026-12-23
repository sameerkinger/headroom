# Code review

Current to version 2.20.6. This document replaces the separate 2.5.0 review: everything found in 2.5.0 is kept below, alongside what 2.6.0 to 2.20.6 added. It covers a line-by-line review of `Headroom.html` for security, correctness and speed, and an independent second review after each round of changes (2.5.0, then 2.6.0). Every fix listed here has a test. The suite has 382 browser tests and 12 merge tests, and all of them pass. Slower release checks are in `tests/deep/`.

## Security

| Area | What was found | What changed |
|---|---|---|
| Script injection | Every value from storage, backups, exports and other teams' files was already escaped before display. There were no inline event handlers, `eval` or `javascript:` links. In 2.6.0 the stand-up, setup guide and feature switches were checked by putting markup into every field: nothing ran. | A Content-Security-Policy now lets only the page's own script run (identified by its SHA-256 hash) and blocks all network access. `tools/csp.py` updates the hash after edits, and the tests fail if it's out of date. The downloaded report has its own policy with no script at all. |
| Prototype pollution | Ids such as `__proto__` or `constructor` in a crafted shared, watched or backup file survived loading. One click on that person's leave cell could mark everyone as off until reload, and a watched file could change global object defaults. | Ids that are built-in property names, or contain unusual characters, are replaced on load. Story ids are prefixed instead, so later pastes still match. Keys in leave, %, confirmations, approvals, answers and stand-up entries are filtered the same way, and lookups during import use a `Map`. |
| Values from the page | Settings, colours, privacy, approvals, goal status and feature switches used `data-*` attribute values as property names. | Each one is checked against a fixed list before use. |
| Large files | Picking the wrong file could freeze the page. | Exports, backups, the shared file and watched files are capped at 25 MB. |
| Ids | Ids came from `Math.random`. | `crypto.getRandomValues`. |
| Newer data | An older copy of Headroom syncing a shared file dropped fields it didn't know, which erased them for everyone. | The data format number goes up whenever a field is added, so older copies stop syncing and ask to be updated. Unknown fields on the top level, settings, teams, people and sprints are now kept rather than dropped. |

## Deleting data

| Area | What was found | What changed |
|---|---|---|
| Permanent delete | People and teams could only be archived. | A person or team can be deleted after typing the name. Blockers, retro actions, sprints, stand-up updates, the change history and the pre-update copy can be deleted too. |
| Deletes undone by sharing | If another copy edited a deleted person, team or sprint before it synced, the item came back. | Deletes are recorded in `deleted`, merged as a union and applied after every merge. |
| Erase everything | It left the pre-update copy, the sync base and the saved file links behind. Run from a second tab, it could empty a shared file for everyone. | It now removes every Headroom key and file link, and it refuses to run while the browser is linked to a shared file. A tab that is sharing ignores an erased state from another tab, and an empty copy never overwrites a full shared file. |
| Leftover names | A deleted person's name stayed in story assignee and "opened by", approvals, answers, notes, logged work, stand-up notes and the ignore list. Removing the name from the history also cut it out of the middle of other words ("Ed" in "Edited"). | All of these are cleared. History matching uses whole words only, and the ignore list keeps a one-way hash instead of the name. |
| Sync base | Stopping sharing left a full copy of the last synced data in the browser. | That copy is removed when sharing stops. |

## Stand-up, setup guide and feature switches (2.6.0)

| Area | What was found | What changed |
|---|---|---|
| Two people starting the stand-up | Each press of Start made its own record. On a shared file, one person's updates disappeared from view and their record never ended. | Each day's stand-up has a fixed id, so everyone who presses Start joins the same record, and Finish closes it. Entries also have a fixed id per person and story, so two people saving at once merge into one entry. |
| Saving without Start | An update saved without pressing Start created a stand-up that showed as running all day and never counted later. | Such a record is created already finished. A stand-up left open on an earlier day counts as ended at its last update. |
| Repeated blockers | "Same as yesterday" on a blocked story raised a new copy of the blocker every day. | The existing blocker is reused, matched by its id or by the same story and text. |
| Focus after saving | Saving a story's update jumped focus and scroll back to the first story. | Focus returns to the same story. |
| Hidden features | Parts of switched-off features still showed or still counted: requests from other teams with dependencies off, the QA item with testers off, the unplanned-work reserve with that feature off, and the Leadership tab reached from another route. | Each is now checked against its switch. A tab or sub-tab that's switched off is never shown. |
| Setup guide | "Skip for now" silently turned off five features. The guide could rename a team to an existing name. Run while viewing a watched team, its buttons were hidden. | Skip keeps every feature on, duplicate names are refused, and the guide always works on your own settings. |
| Retro rules | "Ran over 15 minutes on N of M days" counted records, not days. | It now counts days. |

## Pilot fixes (2.10.1)

- **Points from drop-down labels.** `readPoints` accepts plain numbers, "Label (4)", "Label - 4" or "Label 4", and labels set under Settings → States → Point labels. IDs, dates, ranges, negatives and label values above 100 are not read. The preview names them so they can be mapped or fixed in Excel.
- **Blocked stories.** They come from an optional Blocked or Flagged column or from Settings → States → Blocked. They show in Needs attention (with "Track as a blocker"), Today, the stand-up and the sprint summary. A blocked story doesn't also get a Stale flag.
- **Export date.** An export dated the sprint's first day counts as day one, including the commitment.
  - An export older than the last import only fills in that day's history. The newer stories stay as they are, and importedAt never moves back.
  - The raw label text isn't stored.
- **People.** They can be found by name, role or company. "Move to" plus a Move button archives a person in this team and adds them to another, or restores them there. Leave already marked doesn't move with them, and the confirmation says so.
- **Modules and export date.** One export can feed several teams through an optional Team or module column. A team picks its module (remembered as `T.moduleVal`), and when the export has several modules and none matches the team exactly, import waits for a choice. An optional Export date column sets the "taken on" day, and a date the user picks overrides it.
- **People in several teams.** "Also add" splits the usual %, and copies are linked (`link`) so the Team page can total a person's % across teams and warn above 100. Before a usual % changes, finished sprints get the old % pinned in `sp.pct`, so past capacity never moves.
- **Second independent review:** 3 important and 3 minor findings, all fixed. Halving % changed past sprints, the module filter defaulted to all rows, and the file date overrode the user's date. Minor: matching by name, option values, merge on restore.
- **Older versions:** a 2.10.0 copy drops a story's `blocked` flag when it saves a shared file, and the next paste restores it. Settings survive through `keepExtra`.
- **Independent review:** 3 important and 7 minor findings, all fixed or documented above.
  - An older export would replace newer stories.
  - The point parsing was too loose.
  - The people filter could stay on with no box to clear it.
  - Minor: raw text being stored, move-on-change, focus and live-region labels, print, and duplicate flags.

## Trade-off on approval and sprint summary (2.10.0)

- **Trade-off:** approving a mid-sprint addition records what made room for it: `trade:{kind:"swap"|"risk",out}`.
  - `cleanSprint` keeps `trade` only on approved records with a known kind, so a merged or edited file can't carry a trade-off on a rejected story.
  - The stories offered are open, not in test, not added late, and not already used for another approval's trade-off.
  - The Scope changes select only accepts one of those IDs.
- **Sprint summary:** built as plain text and shown in a read-only textarea through `esc()`.
  - Names follow the stricter of the file's and this browser's privacy settings (`withTeam`).
  - Viewers can select and copy it.
  - Copy uses the clipboard API, and falls back to selecting the text and asking for Ctrl+C.
- **Independent review:** found 2 important and 4 minor issues. All are fixed and tested:
  - The summary textarea was disabled for viewers.
  - The summary could show names when a watched file hid them.
  - A merge could leave a trade-off on a rejected story.
  - The pending approval wasn't cleared when switching sprint or team.
  - Stale or duplicate trade-offs could appear.
  - Focus was lost after Cancel and Close.

## Storage in the browser's database (2.9.0)

- IndexedDB (database `headroom`, store `kv`) holds the data as `{json, at}`, the last-synced base for the three-way merge, and the pre-update copy. localStorage keeps a copy of the data while it fits, plus the save time in `headroom.v1.at`. At start-up the newer copy wins.
- When localStorage is full, the copy there is removed and only the save time stays. Saves go to the database, and a BroadcastChannel tells other tabs, because localStorage change events stop firing in that state.
- If localStorage has a save time but no data, and the database can't be read or has no copy, start-up stops with an error card. It never shows an empty app that could save over the real data. "Start with empty data" sets the unread copy aside as `data-old`, which can be downloaded from Settings, instead of overwriting it.
- Database transactions reject on abort as well as error. Opening the database times out after 4 seconds, and a failed open is retried on the next call. The connection closes on `versionchange` so another tab can delete or upgrade the database.
- A `beforeunload` prompt appears only when the data lives in the database alone and a write is still pending.
- `navigator.storage.persist()` is requested once there is a team. Settings shows usage and whether the browser agreed.
- An independent review found two critical and three important issues in the first version: a failed read at start-up could lead to an empty save over real data, two tabs could overwrite each other silently in the full-storage state, aborted writes left saves stuck, an open could hang, and the last edit could be lost on close. A second review found that "Start with empty data" could overwrite the unread copy. All are fixed and covered by tests.

## Availability and Leadership cards (2.8.0)

- The day codes are now Available (O), Half day (HD) and Not available (P). `wrap()` maps the old W and R to O and S to P through `OLDCODE`, a lookup checked with `hasOwnProperty`, so an unknown value is dropped, never trusted.
- Stored codes did not change, so a 2.7.0 copy can still read a 2.8.0 file and the data format stays at 6.
- The calendar shows ✓, ½ and ✕ from the fixed `TAG` map. Codes are limited to the `CODES` keys on load, and the full label stays in each cell's aria-label.
- Leadership team cards render only numbers and fixed labels; the one free-text line (the health reasons) goes through `esc()` as before.

## Availability, stand-up and Product Owner view (2.7.0)

| Area | What was found | What changed |
|---|---|---|
| Health data | Sick leave was a separate code, which is health-related personal data. | A day is now working, half day or off, and the reason is never recorded. Old sick days load as plain days off. |
| Mixed versions | A 2.6 copy and a 2.7 copy sharing one file rewrote it every 15 seconds, and the 2.6 copy dropped the new stand-up tags. | Data format 6, so older copies stop syncing and ask to be updated. Unknown privacy keys and stand-up fields are now kept for the future. |
| Retention | Trimming old sprints counted weekend days, days outside the sprint and event hours on days off, so capacity changed when it ran. | Only working days inside the sprint are counted, and event hours on days off are kept with the totals. Capacity and hours off stay the same before and after. |
| Product Owner view | With an older sprint selected, the health line described the current sprint. | Health shows only for the sprint it describes; older sprints show whether their goal was met. |
| Stand-up blockers | "Blocked" again on a story could link to a blocker that was already resolved, so it stayed hidden. | The blocker is reopened. |
| Deleting a person | Their day-off totals in trimmed sprints stayed behind. | They're removed with everything else. |
| Accessibility | The message box for the Scrum Master had no label, and repeated Approve buttons and stand-up chips had no story in their names. | Labels added, with the story id in each name. |

## Correctness

- Change history lines written in view-only mode named the watched team. Fixed.
- A person added by hand didn't pick up their stories from earlier pastes. Fixed (`relink()`).
- New data started at an old format number. Fixed.

## Accessibility

- On narrower screens the main tabs show only their icons, and those buttons had no names. Each one now has a label and a tooltip.
- The hours-per-point box in the setup guide had no label. Fixed.
- Selected buttons (stand-up order, the current person) now look selected as well as being marked selected for screen readers.

## Speed

Measured in headless Chrome with 8 teams, 20 sprints each and 144 stories per sprint. Working days, holidays and state lists are now worked out once per render instead of thousands of times, and lookups during import are linear. Timings vary by a few milliseconds between runs.

| View | 2.4.0 (ms) | 2.5.0 (ms) | 2.6.0 (ms) |
|---|---|---|---|
| Leadership overview | 52 | 21 | 26 |
| Leadership companies | 72 | 19 | 26 |
| Leadership risks | 62 | 27 | 29 |
| Dashboard today | 21 | 12 | 13 |
| Dashboard retro | 26 | 16 | 25 |
| Trends | 29 | 10 | 15 |

2.5.0 brought the big drop. In 2.6.0 most views are a few milliseconds slower, partly from run-to-run variation and partly from the new stand-up data. The retro view rose most because it now reads every stand-up in the sprint.

## Known limits

- Anyone who can open the browser profile or the shared folder can read the data, availability and stand-up notes included. Headroom can't encrypt it without a password, and a forgotten password would mean lost data.
- `frame-ancestors` can't be set from inside a page, so the GitHub Pages copy could be shown inside another site. It holds no sign-in, so the risk is low.
- Backups you downloaded earlier keep whatever was in them at the time.
- Change history lines written under a team's earlier name aren't removed when the team is deleted.
- Everyone who shares a file needs to run the same data format. A copy that's out of date stops syncing until it's updated.
- Edit `src/`, then run `python3 tools/build.py`. It rebuilds `Headroom.html` and its CSP hash; the tests fail if the two don't match.

## Leadership, health rules and source layout (2.11.0)

- **Source in modules.** The code lives in `src/` (a page shell, 3 CSS files and 24 script files) and `tools/build.py` joins it into the single `Headroom.html` and stamps the CSP hash. The split was checked to rebuild the old file byte for byte. The tests fail if `Headroom.html` doesn't match `src/`.
- **Health rules.** Ten thresholds live in `settings.rules`. `cleanRules` range-checks them (0 to 300) and keeps each pair in order. Every coloured number on Leadership, the report, Trends and Help reads them, and values are rounded before colouring so the shown number and its colour agree. A watched team is judged by the viewer's rules. "Suggest from our last sprints" only previews until the user applies it.
- **Names in typed text.** With names hidden, full names and aliases of people on any team are replaced with [name] in blockers, retro actions, story titles and replies on Leadership and in the report. Single first or last names match only when capitalised, and common words that are also names (Will, May, Dev and others) are skipped. Team names are never replaced. Names Headroom doesn't know are shown as typed; Settings says so.
- **Prototype-safe maps.** Counts keyed by typed text (companies, epics, people, stories) use objects with no prototype, so a name such as "constructor" can't break them.
- **Reviews:** two independent reviews (1 high, 10 medium, several low findings), all fixed. The high one: chart bars vanished when the report was printed, because browsers drop backgrounds; `print-color-adjust:exact` keeps them.
- **Deep tests** (`tests/deep/`): 550 random programs with hostile values, 19 messy imports, upgrades from 2.8.0 to 2.10.1 and rollback to 2.10.1, 20 teams, light, dark and phone layouts with contrast checks, two tabs at once, and an empty start. They found the prototype bug, a phone layout bug and two contrast misses, all fixed.

## Drill-down and PODs (2.12.0)

- **Drill-down.** Headline tiles and scorecard cells open a side panel (`src/js/14-drill.js`): teams worst first, then one team's stories, people or blockers. The page behind is `inert`, Tab stays in the panel, focus survives redraws and returns to the opener, and Esc goes up a level.
- **Privacy in the panel.** With names hidden, load per person is replaced by counts per band, because a role and its hours can point at one person. Owner columns appear only when names are shown. Blocker text and unknown team names go through the name scrubber.
- **PODs** (`src/js/14-pods.js`). People are joined across teams by `link` or by name; ambiguous names and aliases are skipped. Home is the highest %, then the original seat, then team order. Stories of archived members count as their old POD's own work. A name shows only if the viewer and every team involved allow names; otherwise counts per POD pair, with roles only for groups of `MINCO` (3) or more.
- **Reviews:** two independent reviews (3 high, 8 medium, several low findings), all fixed. The high ones: per-person load identified people when names were hidden; moving someone made their old team's work look like help; a watched file that hides names could leak them into PODs.

## Security review and passphrase lock (2.13.0)

- **Review.** A security review and an end-to-end test of 2.12.0 confirmed the strict Content-Security-Policy, found no script injection or prototype pollution, no names in the report or Leadership HTML with names hidden, and no secrets in the git history. A 230-click crawl across 33 screens found no errors. It also found that every page opened from a file shares Headroom's browser storage in Chrome and Edge, that empty person links changed on every load, and that a second team didn't bring up Leadership.
- **Passphrase lock** (`src/js/02-lock.js`). Optional. Values that hold team data are sealed with AES-GCM under a 256-bit key from PBKDF2-SHA-256 (600,000 iterations, random salt). The key is non-extractable and kept per tab. Each write has a new IV, and each value is bound to its slot name. Sealed values live under their own names (`data.s` and so on), so older versions find nothing and can't overwrite them. After unlock, anything left readable is sealed, and a sealed copy it replaces is set aside rather than dropped. No readable copy stays in localStorage. Turning the lock off needs the passphrase.
- **Independent review of the lock:** no crypto problems. One high finding (an older Headroom tab could keep writing readable data) and three medium ones (older versions could overwrite locked data, one damaged copy blocked every save, a double click could interleave two runs), all fixed with tests. Accepted and documented: the lock protects privacy, not against tampering.
- **Build pipeline.** GitHub Actions are pinned to commit SHAs. A release workflow rebuilds `Headroom.html` at the tag, checks it matches the download byte for byte, and publishes a build-provenance attestation.

## Commitment as planned, and a made-up program as a test (2.20.6)

A functional test built three teams, five PODs and four sprints through the app's own screens on a simulated clock, pasted 15 exports, and compared every figure with numbers worked out separately. It found 15 discrepancies. The main one: the commitment shrank whenever a committed story was taken out or cancelled, so say/do read 87% where the plan gave 72%. The commitment now keeps those stories, with a setting to count only what is left. An independent review of the fixes raised 14 points; the ones that needed a change are fixed, including linking two people only when the user says they are the same person, and stories dropped before the sprint starts leaving the commitment. Known limit: a committed story that is done and then missing from a later export drops from both the commitment and the done figure, so the export should include every state. The test is kept as `tests/deep/program.py` (50 checks). Stories by state and combined Trends, added in the same release, were reviewed independently (10 findings, all fixed) with checks in `tests/deep/combined.py`.

## Stories with All teams picked (2.20.5)

A user found that Stories asked him to pick a team in the combined view, which blocked the daily paste. Stories now offers the program paste there, goes straight to the split across teams, and lists every team's current stories. Reviewed by the author: it reuses the split import reviewed in 2.20.0 and 2.20.4. Tests in `tests/deep/combined.py` (24 checks): the paste lands each story in its team, the list counts and filters by team, and the user returns to the combined Dashboard.

## All teams combined, people in several PODs, mid-sprint counts across teams (2.20.4)

Two independent reviews (14 and 11 findings) were fixed with tests in `tests/deep/combined.py` and `tests/deep/midsprint.py`:

- **Mid-sprint counts after a split or a move (reported by a user).** A team made mid-sprint set its commitment from everything its first paste received, so stories added mid-sprint in the old team counted as committed there, and the old team logged them as taken out. A story a split sends to another team now keeps its commitment and first-seen day; the team it left records a move. Only clear move records are used, so a story a team committed or removed on its own, with a reason, is never rewritten. Test: Sameer's two flows, a person moved or a team built by hand.
- **Paste days.** A team made mid-sprint counts the program's earlier paste days, but only for days before its own first paste.
- **Combined view.** With All teams chosen, a watched team's settings no longer leak into the totals, Settings and the wizard ask for a team, opening a team leaves the combined view, burndowns group teams by their actual working days, and done against time only uses running sprints.
- **PODs.** Removing a POD now clears it from its people; an older copy that only changes the main POD is respected; a person can be in up to 10 PODs; tick boxes name both person and POD for screen readers.

## Line-up, team map and negative tests (2.20.3)

`tests/deep/negative.py` (35 checks) tries hostile names and pasted script in every new field, header-only and junk pastes, crafted files with junk in PODs, user-ID maps, the capacity flag, moved-story maps and story fields, empty and odd states, copy and line-up edge cases, same-name people, view-only teams, map privacy and a 5,000-row split. `fuzz.py` now changes the 2.20 fields at random and opens every new sub-tab.

- **Found and fixed:** a story id repeated in an export landed in two teams when the export was split. The first row now wins, as in a single-team import. Test: "a repeated story id is imported once".
- **Privacy on the map:** with names hidden, a POD of fewer than 3 people isn't named, using the same rule as roles. Test: "a one-person POD isn't named when names are hidden".

## PODs inside a team (2.20.2)

An independent review found no blocking issues and ten smaller ones, all fixed:

- **A POD catching every story.** A team that imports with a module filter gives every story that module, so a POD with the same name would have taken them all. The team's own filter no longer picks a POD. Test: "stories count per POD by assignee and by module column".
- **Archived people.** Stories of someone archived in the team count as No POD, not in their old POD, so a POD doesn't show work with nobody to do it. Stories that move in with their people drop the old team's module.
- **Stored data.** POD ids are checked on load and made unique, and "No POD" can't be used as a name.
- **Speed.** Each team's POD figures are worked out once per screen.
- **Other fixes:** each rename box names its POD for screen readers, table headers have a scope, an overrun says "behind" as well as turning red, and removing a POD with people in it asks first.

## Shared sprints and stories that move with people (2.20.1)

An independent review found 14 issues, all fixed with tests in `tests/deep/split.py`:

- **Moves undone by a paste.** A normal paste of the new team's export dropped the moved story, and the old team's paste brought it back as added scope. Both sprints now remember the move (`movedIn`, `movedOut`, validated on load), so each team's paste keeps it. Tests: "the new team's own paste keeps the moved story, committed" and "the old team's paste doesn't take it back".
- **Commitment.** Moving a story into a sprint with no commitment yet would have fixed the commitment to that one story. The story's commitment is now added when the sprint's commitment is set.
- **What moves.** Done and cancelled stories stay where they were. Only stories of people archived in the old team move, matched by link, or by name only when neither copy has a link. Moving one person moves only their stories.
- **Overlapping sprints.** Copying sprints and "create in my other teams" skip any team that already has a sprint on those dates, and the selected sprint is fixed afterwards.
- **Other fixes:** the moved story's `importedAt` isn't copied (it could turn the team's first paste into a history-only load); approvals move with the story; the add-team message keeps both lines.

## Teams from one export, capacity off, story history, lead time and outlook (2.20.0)

Two independent reviews of 2.20.0 found 24 issues in all, every one fixed with a test in `tests/deep/split.py` or `tests/deep/history.py`:

- **A story counted twice.** When a split export moved a story to a person on another team, the team it left kept its copy if it got no other rows. That team's sprint now drops the story and logs it as taken out. Test: "a moved story is in one team only".
- **History loads reported as imports.** An export older than a team's last paste only fills in history, but the split still said it had imported. Those teams are now named as loaded as history.
- **Name matching.** Stripping a bracketed ID first stopped "Priya (P2)" and older "Name (ID)" aliases from matching. The exact name and aliases are now tried first. Short tokens such as Jr., L2 and v2 aren't read as IDs, and an ID seen next to two names is ignored.
- **People on two teams.** Their stories moved to the home team on every paste. A story now stays in a team the person is on.
- **Privacy.** User IDs are kept only from rows imported into the team, and saving an ID as someone's other name is logged.
- **Capacity outlook.** Month totals ignored leave marked in a sprint's grid and took a whole sprint's Scrum event hours off a few days. Months now add up slices of the sprints that cover them, and a running sprint counts from today.
- **Lead time.** A planned release date counted as a release, and a done story pasted again in the next sprint counted in both. Only past release dates on or after done count, and a story counts in the sprint it finished in.
- **Other fixes:** focus lands on the radio you picked; the import message counts only stories taken out by that paste; only the starting team keeps the split export's column mapping; an archived person picked for a team is restored; the split choice is kept in this browser, not the shared file.

## Backlog readiness (2.19.0)

An independent review of backlog readiness found one high issue and several medium ones, all fixed with tests:

- **Two different commit numbers.** With no say/do history, the backlog line used the full capacity while Plan next sprint recommended less, so the backlog could look ready when Plan disagreed. Both now use one shared rule for the recommended commit. Test: "the commit line matches Plan next sprint's recommended commit".
- **Empty rich-text cells counted as filled.** ADO exports acceptance criteria as HTML, and an empty field arrives as `<div><br></div>`. Tags and non-breaking spaces are now removed before the check. Test: "an empty rich-text cell is not acceptance criteria".
- **The boot-order trap again.** The backlog size limit was defined in a file that loads after saved data is read, so a reload without the browser database opened empty, the same failure as 2.17.0. The existing reload test caught it before the review; the constants now live in the first file.
- **Other fixes:** duplicate IDs keep the higher-ranked row and match in any letter case; points are capped the same way on paste and on reload; a refused paste stays in the box; a header-only paste gets its own message; cancelled stories no longer count as already planned; "untouched for 60 days" counts calendar days; the commit line never sits above the first row; Show all works in view-only, and the Today reminder doesn't appear there.
- **Privacy:** only yes/no flags are kept for acceptance criteria, description and dependencies. Test: "only whether acceptance criteria exist is kept, never their text".

## Stakeholder email (2.18.0)

An independent review of the stakeholder email found one high issue and five medium ones, all fixed with tests:

- **A name in the sprint goal reached the email.** The goal went onto the card as written, and the existing name filter only ran when names were hidden for leaders. The email now always replaces team members' names in the goal, team and sprint names, in any letter case. Names that are also ordinary words are left so sentences stay readable, and the screen says so. Tests: "a name in the sprint goal never reaches the email", "lower-case and capital names are scrubbed too".
- **Other fixes:** an older sprint's start card no longer counts today's blocked list; Start or End is remembered per sprint; an empty sprint says there's nothing to share instead of showing green; copying the subject has a fallback; the app's table borders no longer reach the card; print shows only the card.
- **Pasting:** the card is built from tables with inline styles. The legend uses coloured characters and the shaded parts are table cells, so the layout holds in Outlook as well as Gmail.

## Stories taken out mid-sprint (2.17.0)

An independent review of the removal tracking found one critical issue and three medium ones, all fixed with tests:

- **A saved reason broke start-up.** The list of reasons was defined in a file that loads after the saved data is read, so any saved reason threw an error while loading. With the browser database the app recovered; without it, the app opened empty and the next save would have overwritten the data. The list now loads first. Test: "a saved reason survives a reload without the browser database", which reloads the page with the database switched off and fails on the old code.
- **One reason covered two removals.** Reasons were keyed by story alone, so a story taken out, brought back and taken out again inherited the first reason. They're now keyed by story and day. Test: "taken out a second time, the story needs a new reason".
- **Smaller fixes:** the retro topic no longer claims a metric it doesn't track, the Leadership scope detail lists the stories taken out, a later sprint starting the same day is found, and a story taken out twice counts its points once.

## Blocked stories across sprints, stand-up and look (2.16.0)

An independent review of 2.16 found three high issues, all fixed with tests:

- **Hand closes lost their time.** The close time was cleaned as a plain date, so it came back empty after a reload and a closed story showed as open again. It now keeps the full time. Test: "a hand close keeps its time and holds after a reload".
- **A close could hide a story blocked again.** The list is rebuilt from the sprints each time; a close now holds only until the story is blocked at a later sprint's end or comes back blocked. A story blocked again after it moved on starts a new entry, and a cancelled one leaves the list. Tests: "a hand close doesn't hide a story blocked again later", "a cancelled blocked story leaves the open list".
- **A stand-up ended on idle couldn't restart.** Today's record now means the one still running. Test: "a new stand-up starts after one ended on idle".
- **Also fixed:** the import message was drawn and then wiped by a second draw; header pickers stayed hidden when Leadership was off; phone chart labels collided; the blocked list is capped at 25 rows with Show all.

## UI and UX review fixes (2.15.0)

Two reviewers audited 2.14.0, one for visual design and one for usability. Their findings on trustworthy numbers and findability went into 2.15.0, and an independent code review then checked the change.

- **Approvals had two paths.** Merging Scope changes into the Product Owner view put a second approval control beside the decision card, and it skipped the required trade-off. The scope list now shows decisions as text with a Change button that reopens the decision. Test: "the merged scope log has no second way to approve".
- **The sprint check rejected Azure DevOps exports.** Iteration paths such as `Proj\Team\Sprint 24` never matched "Sprint 24". Matching now uses the last part of the path and allows a board prefix, and it still tells Sprint 4 from Sprint 24. Tests: "Azure DevOps iteration paths and board prefixes match the sprint", "an Azure DevOps paste into its own sprint isn't flagged".
- **A future sprint could stay selected.** One rule (`bestSprint`, `fixCurrent`) now picks the opening sprint at start-up from either store, when shared data arrives, after a delete and on a team with nothing selected. Tests: "reloading with a future sprint selected opens the running sprint", "a shared copy without a choice opens the running sprint".
- **Smaller fixes:** the date warning follows the date picked, view-only users can close messages, focus returns to a Leadership decision after its drill closes, My sprint can remove the days off it adds, and Undo works only while the decision is still the one just made.

## Leave planner, calendars, Excel, pilot feedback and a security review (2.14.0)

- **Planned leave** is stored on the person, with no reason field, and counts only when the sprint has no mark for that day. It's shared across a person's linked copies in this file's teams; groups are capped at 12 and indexed by day. Trimming old sprints counts it once, then drops the dates.
- **Holiday calendars:** each person can follow their own list. Every capacity count uses that person's own working days.
- **Excel export** is a real .xlsx built in the page: a stored zip with escaped inline strings, so it can't carry formulas, links or macros. With names hidden it has no names, and no row describes fewer than three people.
- **Developer load:** a story in test counts a set share (default 15%) against its developer, and the testers carry the rest. Free time is flagged to the Scrum Master and the Product Owner.
- **Stale** is now measured as working days in the same state within the sprint, not from the export's Updated date.
- **POD map:** an inline SVG. It shows a name only when every team the person sits in allows names.
- **Reviews:** three independent reviews ran on this release.
  - First, the backlog features: one high, six medium and five low findings.
  - Second, the pilot changes: one critical, four high, three medium and four low.
  - Third, an adversarial security review: no back doors, no injection, two medium findings (a way to skip the retention clean-up, and a page freeze caused by a crafted file) and four low.
  - All were fixed with tests, except two kept by decision. With names hidden, POD help still shows as counts so managers can see who to thank. CI still installs Playwright by version only, with no hash pin.

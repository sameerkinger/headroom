# Changelog

What changed in each release of Headroom. The same notes show inside the app after an update.
This file is written by `tools/build.py` from `src/js/01-core.js`; edit the notes there.
Downloads and checksums are on the [releases page](https://github.com/sameerkinger/headroom/releases).

## 2.20.6

- Say/do is now measured against the commitment as you planned it. A committed story taken out or cancelled mid-sprint stays in the commitment, so a team can't raise its say/do by taking stories out. Past sprints where that happened will show a lower say/do than before. The burndown and burnup carry those stories until the day they left. To count only what is left of the commitment, as Headroom did before, change it in Settings → Health rules.
- Stories by state. A team's Dashboard counts the stories and points in each state, in workflow order. With All teams picked there is a column for each team, and the Stories list can be filtered by state.
- Trends works with All teams picked. Team sprints that start within three days of each other count as one program sprint, with velocity, say/do, spillover, scope added and lead time for all teams together and a velocity line for each team.
- When you add a name that is already on another of your teams, Headroom points it out and offers Same person, so their capacity and leave are counted once. Not the same person undoes it.
- Fixed: a cancelled story is no longer flagged as taken out with no reason. Skipping the setup guide no longer leaves an empty My team beside the first team you add. PODs across teams has a No POD row, so it adds up to the teams' totals. A team with capacity planning off shows no capacity or focus factor in Trends. The capacity outlook compares the days left in a running sprint with the same share of velocity. An older export loaded as history keeps the record of stories that moved team.
- Also: Restore from backup is on the welcome screen, Settings opens with All teams picked, the Excel download has POD sheets, the team map is easier to read, and the Trends tiles and charts line up.

## 2.20.5

- Stories works with All teams picked. Paste the program's export once and it goes straight to the split across your teams. Below it, every team's current stories are in one list with their team, POD and an added mid-sprint mark, and you can filter it to one team.
- With All teams picked, only Team and leave, Sprint, My sprint, Trends and Settings ask you to pick a team.

## 2.20.4

- All teams, combined: pick it first in the team picker and the Dashboard adds up every team's current sprint. You see capacity, committed, done and open points, say/do, blocked stories, a burndown for teams on the same sprint days, a row per team, PODs of the same name added up, and what needs attention anywhere.
- People can be in more than one POD. Tick who's in each POD on Team and leave, or tick a person's PODs in the people table. Their capacity is shared evenly, and their stories count in the first POD you put them in unless the export's Team or module column names another.
- Fixed: after splitting an export or moving a person to a team made mid-sprint, stories added mid-sprint counted as committed in the new team, and the old team logged them as taken out. A story keeps its status and the day it first appeared when it moves team.
- Fixed: a team made mid-sprint showed the days pasted before it existed as missed.
- Data imported with 2.20.0 to 2.20.3: open each team's Dashboard and use Correct the counts where it appears. It only changes stories that clearly moved between teams.

## 2.20.3

- Teams that already exist line up with the current sprint. A team with no sprint running while another team is in one gets Use the same sprints here on its dashboard, and Leadership lists every team out of step and lines them up in one click. Teams that run their own sprint on other dates are left alone.
- The team map under Leadership → People across teams shows each team's PODs with their people. With names hidden it shows counts, and PODs of fewer than 3 people are folded together.
- Fixed: a story that appeared twice in an export could land in two teams when you split it. The first row now wins, as it does for a single team.

## 2.20.2

- PODs inside a team. Under Team and leave, split a team into PODs, such as ITSM and ITOM, and pick each person's POD in the people table. Removing a POD keeps its people in the team.
- A story counts for a POD when your export's Team or module column names the POD, otherwise through the POD of the person it's assigned to.
- Dashboard → By POD shows each POD's people, capacity, committed, planned and done points, open work against time left, and blocked stories. Each team card on Leadership has a line per POD.
- Leadership's PODs tab, where each team counted as a POD, is now called People across teams.

## 2.20.1

- Teams share one sprint calendar. A new team gets the running and upcoming sprints of the team you were on, so it no longer asks you to create a sprint the program already has. A team with no sprints is offered another team's, and New sprint can create the sprint in all your teams at once.
- When you move someone to another team, their unfinished stories in the current sprint go with them, with their commitment, so Leadership shows each team's own committed points. Done stories stay with the team that delivered them. A later paste of either team's export keeps the move.
- People moved before this version: the new team's dashboard offers to bring their stories over.

## 2.20.0

- One export for several teams: after Check the columns, pick Split across my teams by who's on them. Each story goes to the team its assignee is on, into that team's selected sprint, and you see the count for each team before you import.
- Someone on two teams counts for the team with most of their %, and a story already in one of their teams stays there. A story with no assignee stays where it was, and a new one goes to the team you pick. Names that aren't on any team are listed, so you can add them to a team or leave their stories out.
- Capacity planning can be switched off for a team under Team and leave, for example a team another company plans. Its stories, velocity, say/do and blockers still count. The leave reminders, load and over-capacity warnings go, and Leadership leaves the team out of its capacity figures.
- Capacity outlook, under Team and leave, looks one to three months ahead. It shows the sprints you have, the next ones sketched at your usual length, each month and each person. Leave you plan now counts in sprints you create later.
- A story that comes back after being taken out shows when and why it left, wherever it appears again. There's a new reason, No capacity left, and Other now asks for a short note. Trends → Taken out lists every story taken out, with the reasons counted.
- Trends → Lead time shows how many days stories take from Created to done: the median, and the time 85% of stories finish within. Add a Released on column to your export to measure time to production instead. Only release dates that have passed count.
- Opened by shows names instead of user IDs when your export writes Assigned to as Name (ID). Headroom saves each ID as that person's other name.
- If someone sharing your file still runs an older version, a removal reason of No capacity left shows as not recorded for them until they update.

## 2.19.0

- Backlog readiness, under Dashboard → Sprint end: paste the top of your product backlog before planning and see which items are ready and why the others aren't.
- An item isn't ready when it has no estimate, is bigger than any one person's sprint, has no acceptance criteria or description, is blocked or still a draft, has a dependency, was blocked at the end of an earlier sprint, or hasn't been touched for 60 days. A check runs only if your export has the column for it, and the page says which checks are off.
- A line in the backlog shows where the ready items at the top fill the recommended commit, the same number Plan next sprint uses, and how many points short you are.
- Each paste adds to Readiness over time, so you can see whether refinement is keeping up. Plan next sprint shows a one-line summary, and Today reminds you in the last three working days of a sprint if the backlog hasn't been checked that week.
- Headroom keeps only whether acceptance criteria and descriptions are filled in, never their text. Nothing changes in your Scrum tool.

## 2.18.0

- Stakeholder email, under Dashboard → Stakeholder email: a short card for the start and the end of each sprint, built from what you've pasted. Take a screenshot, or copy it and paste it into an email: it keeps its layout in Outlook and Gmail.
- The start card shows the goal, what's committed against capacity and the safe commit, spillover carried in from the last sprint, leave, and what to watch, with a bar of carried-in work, new work and anything over capacity.
- The end card shows the goal result, what got done against the commitment, what spills into the next sprint, stories added and taken out, and blockers.
- It never shows story titles, and team members' names become [name], whatever the privacy setting. A name that is also an ordinary word, like Mark, stays as written, so read the goal before you send.
- Today reminds you on the first two days and the last day of the sprint.

## 2.17.0

- Stories taken out mid-sprint: under Product Owner and scope, record why each one left and whether the Product Owner was told. The export can't say who took a story out, so Headroom records the decision, not a name.
- Each story taken out shows where it went next: back in this sprint, moved to a later sprint, or not in any sprint since. It updates with every paste. A story taken out a second time needs its own reason.
- Until a reason is recorded, Today lists it as a to-do and Leadership asks about it. The Leadership scope detail shows the stories taken out, with why and whether the PO knew.
- The retro suggests a team agreement when stories left the sprint with no reason: a word with the Product Owner first, and the reason in Headroom.
- A story taken out twice now counts its points once in the scope numbers.

## 2.16.0

- Blocked stories from earlier sprints, under Dashboard → Blockers: a story still blocked when its sprint ended stays on the list after you take it out of the next sprint. When a later export has it back and not blocked, it moves on by itself. Stories that never come back can be marked resolved or dropped.
- A sprint-by-sprint table there shows how many stories were blocked at each sprint's end and how many have moved on since.
- A stand-up nobody finished ends by itself after an hour with nothing recorded, so the next one can start cleanly.
- Edit sprint sits next to the sprint name on the Dashboard. Leadership no longer shows team and sprint pickers that changed nothing there.
- A calmer look: leave days are grey hatching, selected buttons are neutral, team cards colour only the number that breaks a rule, and warnings use a clear amber.
- Paste export is the main button on the Dashboard, with Sprint summary, Excel and Print grouped beside it.
- Chart axes end on round numbers, and chart labels stay readable on a phone.
- Fixed: the message after an import sometimes vanished straight away.

## 2.15.0

- The Dashboard views are grouped into Every day, This sprint and Sprint end, as buttons with small count badges. Product Owner and Scope changes are now one view.
- What needs you today lists what needs action first, each with a button that goes there. Checks that came back fine sit in a short list underneath.
- Before an import, Headroom warns when the export looks meant for another sprint or team: the Sprint column, the export date, or names that aren't on the team. Azure DevOps iteration paths and Jira board prefixes still match.
- Creating the next sprint keeps the running sprint selected, and Plan next sprint counts carry-over from it. Headroom opens on the sprint running today.
- Capacity shows each person's open work against the time they have left first. Nobody shows as free and behind at once.
- Approving a mid-sprint addition asks what makes room for it, with no answer picked in advance. You can undo a decision straight after, or change it later from the list below.
- On Leadership, Load says how many teams are over capacity, and each decision opens that team's details.
- The six number tiles show on Today and Capacity only. Messages appear at the bottom of the window. Team and leave starts with leave, and My sprint takes days off further ahead.

## 2.14.0

- Planned leave: under Team and leave, enter someone's days off as soon as you know them, even for a sprint that doesn't exist yet. They count in whichever sprint they fall in. A mark in the sprint calendar overrides them, and no reason is recorded.
- Holiday calendars for other locations: add one in Settings for people who follow different holidays, such as a vendor's office in another state, and pick it for them under Team and leave. Their capacity uses their own holidays.
- Download Excel, on the Dashboard and Leadership, saves a spreadsheet of the sprint and of every team. It follows your privacy setting: with names hidden, it has no names and no row describes fewer than three people.
- When a developer's story moves to testing, only 15% of it still counts against them, for fixes that come back. If that frees a working day or more, What needs you today and the Product Owner tab say so. You can change the share in Settings.
- Stale now means a story has been in the same state for 3 or more working days of this sprint. Before, the count ran from the last edit in your export, so a story pulled in from an old backlog could show as stale for months.
- Leadership → People across teams opens with a map: one box per POD and arrows for the time each gives another POD, solid when it was planned and dashed when it wasn't.
- A quieter look: no coloured bars on tiles, team cards or the header. Status shows as a small dot.
- Security review fixes: trimming old sprints now always removes day-level leave, a badly formed shared file can no longer freeze the page, and a watched file can no longer change your team's capacity.

## 2.13.0

- Optional passphrase lock under Settings → Your data. In Chrome and Edge, other pages opened from files on your computer can read what Headroom keeps in the browser. With the lock on, that data is encrypted, and Headroom asks for the passphrase each time it opens. Close other Headroom tabs before you turn it on. If you forget the passphrase, the data in this browser can't be recovered, so keep a backup or a shared file.
- Will Headroom work here? now checks whether other pages can read Headroom's data, and says what to do about it. The online demo asks you to use sample data only.
- Adding a second team turns on Leadership, so you can compare teams straight away.
- People who aren't linked across teams no longer get a new hidden link each time Headroom loads, so shared files stop changing for no reason.

## 2.12.0

- Every number on Leadership opens a side panel: first the teams behind it, worst first, then the stories, people or blockers behind one team's number. Esc goes back a level, and a button opens that team's own screen.
- The downloaded report has the same drill-down: team lists print, and team details open in the file.
- With names hidden, a team's load shows how many people are over, close to or under capacity, rather than a row per person.
- New PODs view under Leadership: each team is a POD. It shows who each POD is made of, who gives time to other PODs (planned splits and actual work found in exports), and help nobody planned, so managers can thank people.
- Names in the PODs view follow your privacy setting and every team's own. With names hidden, it shows counts, and roles only for groups of 3 or more.
- Also add now keeps the larger half of an odd % split with the person's original team.

## 2.11.0

- Leadership opens with a summary: how many teams are on track, work done against time gone, which way each team is moving, and a short list of decisions and help needed, each naming the team and the next step.
- Compare has a scorecard with trends, plus labelled charts for load, work done, say/do and spillover. Risks are grouped into needs a decision, delivery at risk and follow-up, with a suggested next step for each.
- Dependencies shows who waits on whom. Companies and Epics use clearer bars.
- The downloaded report is a sectioned pack for leaders. It prints in colour on A4 landscape with page numbers.
- Health rules: choose when numbers turn amber or red under Settings → Health rules, or let Headroom suggest them from your last sprints. Nothing changes until you click Use these.
- Will Headroom work here? Settings checks what this browser and computer allow, such as saving data and sharing a team file, and says what to do about anything missing.
- With names hidden, the names of people on your teams are also hidden in typed text such as blockers and retro actions.
- Fixes: odd company or epic names no longer break the Companies tab or the report, the Team tab fits a phone screen, and two low-contrast labels are easier to read.

## 2.10.1

- Export date: add an Export date column (or pick the date) and Headroom treats the export as that day's data, so the sprint's first-day export counts as day one. An older export only fills in history.
- One export for several teams: a Team or module column lets each team take only its own rows, and the choice is remembered.
- Points from drop-downs: labels such as Med (4) are read as 4; set others under Settings → States → Point labels. Values that can't be read are listed before import.
- Blocked stories from the state or a Blocked column show in Today, Needs attention, the stand-up and the summary, with Track as a blocker.
- People: find them by name, move them to another team, or add them to a second team with their % split. A warning shows when someone's total is over 100%.

## 2.10.0

- Trade-off on approval: approving work added mid-sprint asks what makes room for it, a story moved out or the risk accepted, and records the answer.
- Sprint summary: one button on the Dashboard gives plain text to paste into an email or chat. People's names are left out unless your privacy setting allows them.
- A security fact sheet for IT teams (docs/security.md in the repository).
- The About screen names the author.

## 2.9.0

- Safer storage: your data now lives in the browser's database, which holds far more than the old 5 MB limit. Existing data moves over on its own.
- Headroom asks the browser not to clear your data, and Settings → Your data shows how much space is used.
- If the saved data can't be read when Headroom opens, it stops with a message instead of starting empty, so nothing gets overwritten.
- Two open tabs keep each other up to date.

## 2.8.0

- Simpler availability: Available, Half day or Not available. Office, work from home and remote are now one status, and older data converts on load.
- One tap marks someone Not available today.
- Leadership team cards are easier to scan: the reason for each status sits at the top, with a progress bar against sprint time, gauges for load, say/do and goals, and tiles that turn amber or red when something needs attention.

## 2.7.0

- Availability only: a day is working, half day or off, and the reason for a day off is never recorded. Older data keeps the day off and drops the reason.
- Data format 6: everyone sharing a file should update together.
- Faster stand-up: one tap per story (on track, same as yesterday, moving to test, done, needs help, blocked) with an optional note.
- Product Owner view: the sprint goal's health, additions waiting for a decision with one-click approval, progress by epic and stories at risk of carrying over.
- Testers see stories reported "moving to test" at the stand-up before the next paste. Roles come from a short list.
- My sprint uses neutral wording when someone has more work than capacity, and people viewing the owner's file can copy a ready message to ask for a change.
- Dependencies on people outside Headroom can carry a promised date and turn red when it's missed.
- Leadership → Compare shows say/do per team over the last six sprints.
- Settings → Keeping data trims day-by-day availability after 6, 12 or 24 months and keeps the totals.

## 2.6.1

- Settings → About links to the latest release and has a Send feedback link (it opens a GitHub issue with only the version filled in).
- Sample data now uses neutral teams: Payments, Mobile and Platform.

## 2.6.0

- Setup guide: three short steps with tips on first use: your team and sizing, the features you need, and what to do next.
- Features: switch stand-up, testers, retro suggestions, unplanned work, leadership, dependencies, companies and epics on or off at any time. Off only hides; data stays.
- Daily stand-up: a 15-minute timer with a fair share per person, by person or by walking the board, one-tap updates, and blockers raised on the spot. Stand-ups also feed the retro suggestions.
- A logo, tab icons and a favicon.
- Data format 5: everyone sharing a file should update together. Fields from newer versions are now kept.

## 2.5.0

- Delete anything: people and teams (type the name to confirm), blockers, the change history and the pre-update copy. Archive is still there to keep history. Erase everything now removes every trace in the browser.
- Security: a strict policy blocks all network access and any script but Headroom's own; file sizes are capped; settings and form values are checked against fixed lists.
- Data format 4: deletes are remembered, so another copy of a shared file can't bring a deleted person, team or sprint back. Everyone sharing a file should update together.
- Faster with many teams and sprints, and comments throughout the code.

## 2.4.0

- Data format 3: everyone sharing a file should update; older copies stop syncing instead of dropping companies. Fields from future versions are now kept by this one.
- Company per person, for programs where several companies supply people.
- Leadership → Companies compares them on promised against available capacity, spare capacity, say/do, spillover, late finishes and blockers, as company totals only.

## 2.3.0

- The first stories paste fills an empty team from Assigned to, with names cleaned up and the export spelling kept. Untick anyone who isn't on the team; unticked names are remembered.
- People without a role are flagged on Team and leave so roles get checked.

## 2.2.0

- Archive replaces Remove and Delete for people and teams, so past sprints, leave, KPIs and retro history are always kept. Archived teams can be opened from Team and leave and restored.

## 2.1.1

- The app file is now Headroom.html. In Chrome and Edge your data carries over; the old index.html just points to the new name.

## 2.1.0

- View-only mode: team members open the owner's file to see their Dashboard, calendar, Trends and My sprint without editing.
- Setup and help for the one-owner model, with a deputy.

## 2.0.0

- One file per team: each team keeps its data in its own folder.
- Leaders and Scrum of Scrums add teams' files read-only and see all teams on the Leadership tab and in the report.
- Dependencies across files: answers are saved in the answering team's own file.

## 1.9.0

- Daily rhythm: paste once a sprint day and Headroom keeps a record per day; everyone confirms their own leave, so the capacity sheet isn't needed.
- My sprint: each person sees their stories, load and leave, and marks their own leave.
- Developers and QA: separate capacity, and a waiting-for-test queue by day.
- Dependencies both ways: the other team accepts with a promised date or declines; notes on the Scrum of Scrums board.
- Today: one checklist for the Scrum Master each morning.

## 1.8.0

- First-time setup: choose to keep data on this computer, start a shared team file in OneDrive or SharePoint, or join one.

## 1.7.0

- Before the retro: suggested actions from the sprint's data, each with its evidence. Add them as retro actions, and see whether the number improved in later sprints.

## 1.6.1

- The sprint calendar is back at the top of Dashboard → Capacity, with an Available row showing how many people are in each day.

## 1.6.0

- Warnings when story data is out of date, on the Dashboard and the Leadership tab.
- Today panel: mark someone sick, off or working from home in one tap.
- Unplanned work: a reserve for incidents and support, and a log of what came in.
- Team health based on whether open work fits the time left, not a straight-line burndown.
- Blockers and cross-team dependencies, with a Dependencies board for Scrum of Scrums.
- Epics and features across teams.
- Change history with names, and who approved each addition.
- Privacy settings for what leadership sees.
- Relative points for teams that don't convert points to hours.

## 1.5.0

- Help tab: getting started, a searchable glossary, every calculation with examples, sharing and updates, and common questions.

## 1.4.0

- Sprint goal met: record yes, partly or no at the end of each sprint; leadership sees goals met per team.
- Retro tab: sprint facts and retro actions that stay open until someone closes them.
- Plan next sprint: capacity from leave already marked, a commit range from past sprints, and what is likely to carry over.
- Safer updates: a copy of your data from before each update, and a guard against older copies changing newer data.

## 1.3.0

- Share with your team through one file in a OneDrive or SharePoint folder.
- Download a read-only leadership report.

## 1.2.0

- Several Scrum teams and a Leadership tab.
- Sub-tabs instead of long pages.
- Brand colours.

## 1.1.0

- Scope changes with approvals, removed and re-estimated stories.
- Say/do, spillover, focus factor and other KPIs.

## 1.0.0

- First release.

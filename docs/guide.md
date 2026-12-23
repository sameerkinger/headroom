# Headroom guide

Everything Headroom does, in detail. For a quick start, see the [README](../README.md).

## What it does

### Product Owner view

Dashboard → Product Owner answers the questions a Product Owner brings to the sprint: is the goal safe, what was added mid-sprint and is waiting for a yes (approve or decline in one click), how each epic is moving, and which stories are at risk of carrying over.

### Set up for your team in three steps

The first time you open Headroom, a short guide asks for your team name, sprint length, focus hours and how you size stories, then which features you need, with a tip for each. Capacity, leave, stories, burndown, scope changes, blockers and trends are always on. The rest can be switched on or off at any time under Settings → Features:

- Daily stand-up
- Separate developers and testers
- Suggested retro actions
- Unplanned work
- Several teams and a leadership view
- Dependencies between teams
- People from several companies
- Epics across teams

Switching something off only hides it. Its data stays and comes back when you switch it on again.

### Daily stand-up

Dashboard → Stand-up keeps the meeting to 15 minutes. A clock shows the time used and each person's fair share; it turns red when time runs over. Whoever runs the meeting picks a person (or walks the board, starting with the stories closest to done) and records each story with one tap: on track, same as yesterday, moving to test, done, needs help or blocked, with an optional note. A blocker raised at the stand-up becomes a real blocker straight away, so it shows on the Dashboard and the Leadership tab.

Each stand-up is kept with the sprint. Stories reported "same as yesterday" three times, or stand-ups that keep running over, show up as suggested retro actions. Notes stay with the team; leadership sees blockers, not what people said.

### A daily rhythm instead of a spreadsheet

Headroom replaces the capacity sheet. On day 1 everyone opens **My sprint**, marks their leave and confirms it. Every sprint day someone pastes the stories export once; Headroom keeps a record per day (Day 1, Day 2 …) and shows any missed day. Every morning the Scrum Master opens **Dashboard → Today**, a checklist of what needs them: today's paste, who hasn't confirmed leave, who is out, additions to approve, requests from other teams, overdue blockers, overload and the test queue.

### For each team member

**My sprint** shows a person their own stories, load against capacity, leave for this sprint and the next, and what they own to follow up. Testers also see what's waiting for test. Developers and QA get separate capacity on the Dashboard, with the test queue by day, so the end-of-sprint pile-up shows early.

### Several teams, one leadership view

Add as many Scrum teams as you run (Payments, Mobile, Platform and so on). Each has its own people, sprints and leave. The Leadership tab shows every team's current sprint side by side: a health status with the reasons behind it, progress against the sprint calendar, load against capacity, work added mid-sprint and how much of it lacked approval, and recent say/do and spillover. Compare puts the teams in one table and two charts, using percentages because story points mean different things in different teams. Risks lists unapproved additions, overloaded people and carried-over stories across all teams.

A team is off track when more than 25% of its commitment is behind the ideal burndown or three or more people are over capacity. It is at risk when it is 10% behind, anyone is over capacity, work was added without approval, the plan is above capacity, or recent say/do is under 70%.

### Capacity from real attendance

Add your team on the page, then mark each day on a 10-day calendar as Available, Half day or Not available. A day nobody marks counts as available. An unplanned absence is one tap ("Not available today"). Headroom records only whether someone is available, never where they work or why they're out. The same calendar sits at the top of the Dashboard, with an Available row showing how many people are in each day. Public holidays come off automatically, and you can set a person's share of time on the team (80% if they split time with another team) or add a town hall that takes two hours from everyone.

Leave you know about ahead of time goes under Team and leave → Planned leave, at the top of the page: pick the person and the dates, whole days or one half day. Team members can add their own under My sprint → Days off further ahead. It counts in whichever sprint the dates fall in, including sprints you haven't created yet, and shows in the calendar with a dashed outline. Marking the day in the sprint calendar overrides it.

### Free time when work reaches test

When a developer's story moves to a testing state, only a share of it (15% by default, for fixes that come back) still counts against them; the rest becomes the testers' queue. If that leaves someone with a working day or more free, "What needs you today" and the Product Owner tab say so, for example "Karan: about 4 pts free". A story sent back to in progress counts in full again. Change the share under Settings, next to the testing states.

### Capacity against allocation

Paste the stories export from your Scrum tool and Headroom compares each person's assigned points with their capacity. Once the sprint is running, each person's "Now" line compares open work with the time they have left, and that's the line to act on. It says "behind by" or "free", never both, and it suggests stories to move from people who are behind to people with spare time.

### A safe commit line

After your first finished sprint, Headroom multiplies capacity by your recent say/do ratio (committed points actually done, where the commitment includes committed stories taken out or cancelled since) and warns you when the plan goes above it.

### Things that need attention

Stories with no points, stories bigger than half a person's sprint, stories with no update for a few working days, stories carried over from earlier sprints, work added after the sprint started, and stories with no owner.

### Scope changes and approvals

Dashboard → Product Owner and scope lists stories added after the sprint started, with the date they appeared and who opened them. The Product Owner approves or declines each one there, since exports carry no approval field. Approving asks what makes room for the story: nothing (the risk is accepted) or a story that moves out. Nothing is picked in advance. Straight after a decision you can undo it, and Change on a decided story puts it back up for a decision. Headroom also compares each paste with the one before, so stories removed mid-sprint and points re-estimated mid-sprint show up too.

### Stakeholder email

Dashboard → Stakeholder email makes a short card for the start and the end of the sprint, from what you've pasted. Pick Sprint start or Sprint end; Headroom remembers the choice for each sprint. The start card has the goal, what's committed against capacity and the safe commit, spillover carried in from the last sprint (stories still open when it ended), leave, and what to watch, with a bar of carried-in work, new work and anything over capacity. The end card has the goal result, what got done against the commitment, what spills into the next sprint, stories added and taken out, and blockers. Take a screenshot, or use Copy for email and paste it into Outlook or Gmail, where it keeps its layout; Copy subject gives the subject line. The card never shows story titles, and team members' names become [name] whatever the privacy setting. A name that is also an ordinary word, like Mark or Will, stays as written, so read the goal before you send. Today reminds you on the first two days and the last day of the sprint.

### Backlog readiness

Dashboard → Backlog readiness checks the top of your product backlog before planning. Copy the backlog from your Scrum tool with its header row, in backlog order, and paste it in. Columns for backlog priority or stack rank, acceptance criteria, description, dependencies and last changed date make the check sharper; a check whose column is missing is switched off, and the page says so. An item is ready when it has an estimate no bigger than one person's sprint, acceptance criteria, a description, no block or dependency, isn't a draft, wasn't blocked at the end of an earlier sprint, and has been touched in the last 60 days. Items already in a current or upcoming sprint are skipped. A line shows where the ready items at the top fill the recommended commit from Plan next sprint. Paste again after refinement: Readiness over time keeps one entry per paste. Headroom keeps IDs, titles, points and yes/no flags, never the text of acceptance criteria or descriptions, and nothing changes in your Scrum tool.

### Several teams in one export

Set up each team and its people under Team and leave first. Then paste the whole program's export and, after Check the columns, pick Split across my teams by who's on them. Each story goes to the team its assignee is on, into that team's selected sprint. Someone on two teams counts for the team with most of their %, and a story already in one of their teams stays there. Stories with no assignee stay where they were; new ones go to the team you pick. Names that aren't on any team are listed, so you can add them to a team or leave their stories out. A story that moves to another team is taken out of the sprint it left.

If your export writes Assigned to as Name (ID), Headroom shows the name in Opened by too, and saves the ID as that person's other name.

### All teams, combined

Pick All teams (combined) at the top of the team picker. The Dashboard then adds up every team's current sprint: capacity from teams with capacity planning on, committed, done and open points, say/do weighted by points, blocked stories, a burndown for teams on the same sprint days, a row per team, PODs with the same name added up, and what needs attention in any team. Stories works too: paste the program's export once and it's split across your teams, with every team's stories listed below. Trends shows the program sprint by sprint, and the Dashboard counts stories by state for each team. Team and leave, Sprint and My sprint ask you to pick a team.

### Teams on the same sprints

A new team gets the running and upcoming sprints of the team you were on. A team with no sprints is offered another team's on its dashboard, and New sprint can create the sprint in all your teams at once (a team that already has a sprint on those dates is skipped). Each team keeps its own stories, leave and commitment.

A team you already had that has no sprint running, while another team is in one, gets Use the same sprints here on its dashboard. Leadership lists every team out of step and lines them up in one click.

When you move someone to another team under Team and leave, their unfinished stories in the current sprint move with them, together with their commitment. Done stories stay with the team that delivered them. A later paste of either team's export keeps the move.

### PODs inside a team

Team and leave → PODs in <team> splits a team into PODs, such as ITSM and ITOM. Tick who's in each POD there, or tick a person's PODs in the people table. Someone can be in more than one POD: their capacity is shared evenly, and their stories count in the first POD you put them in unless the export's Team or module column names another. A story counts for a POD when the export's Team or module column names the POD, otherwise through the POD of the person it's assigned to. Dashboard → By POD shows each POD's people, capacity, committed, planned and done points, open work against time left and blocked stories, and each team card on Leadership has a line per POD. Removing a POD keeps its people in the team. Leadership → People across teams shows who gives time to more than one team, and its map lists each team's PODs with their people.

### Capacity planning on or off

Team and leave → Capacity planning. Turn it off for a team whose people and leave someone else manages, such as another company's team. Its stories, velocity, say/do, scope and blockers still count. Headroom stops asking about leave, drops the load and over-capacity warnings, and leaves the team out of Leadership's capacity figures. Plan next sprint recommends from velocity.

### Capacity outlook

Team and leave → Capacity outlook looks one, two or three months ahead. It lists the sprints you have and sketches the next ones at your default sprint length, then adds each month and each person. Leave entered under Planned leave shows straight away, and a sprint created later picks up the same leave and holidays.

### Lead time

Trends → Lead time needs the Created column. It shows how many calendar days stories take from Created to done, as a median and the time 85% of stories finish within, per sprint and over the last three. If your tool has no deploy date, add a column called Released on in Excel and fill it in for stories you've released. Headroom then measures time to production. A release date in the future is ignored.

### Stories taken out mid-sprint

When a paste no longer has a story the sprint had, Headroom lists it under Dashboard → Product Owner and scope → Taken out mid-sprint. Record why it left (sprint goal changed, blocked, no capacity left, split or replaced, too big for the time left, priority changed by the PO, duplicate, or other with a short note), tick whether the Product Owner was told, and add a note if it helps. The export can't say who took a story out, so Headroom records the decision rather than a name. Each row shows where the story went next, from later pastes: back in this sprint, moved to a later sprint, or not in any sprint since. A story taken out a second time needs its own reason. Until a reason is recorded, Today lists it as a to-do, Leadership asks about it, and the retro suggests agreeing as a team that a story leaves the sprint only after a word with the Product Owner. If the story comes back, in this sprint or a later one, it shows when and why it was taken out wherever it appears. Trends → Taken out lists every story taken out across sprints, with the reasons counted.

### Blocked stories from earlier sprints

Dashboard → Blockers keeps a list of stories that were still blocked in the last paste before their sprint ended. Take them out of the next sprint if you like: the list keeps them. When a later export has one of them back and not blocked (or done), it moves on by itself and counts as unblocked in that sprint, even if you paste before the new sprint starts. If it comes back still blocked, it stays open. A story that never comes back can be marked Resolved or Dropped, and a cancelled one leaves the list on its own. A table shows, sprint by sprint, how many stories were blocked at the end and how many have moved on since. Paste on the sprint's last day before you clean up, so the list sees what was blocked.

### Checks before an import

Before you import, Headroom checks that the export fits the sprint and team you have open. It warns when the Sprint column names another sprint (an Azure DevOps iteration path or a Jira board prefix still counts as a match), when the export date falls outside the sprint, or when fewer than half the names are on the team. If the export names another sprint you have, one button switches to it.

### KPIs

Velocity with a forecast range for the next sprint, say/do ratio, spillover rate, scope added as a share of the commitment, unapproved additions, focus factor and hours off. The Trends page also shows where mid-sprint work comes from (grouped by "Opened by"), say/do and spillover per person, and stories that spill over again and again. Every formula is written out on the page under "How each KPI is calculated".

### For Scrum of Scrums

Each team raises blockers under Dashboard → Blockers: impediments inside the team, waits on another team, or waits on someone outside, each with an owner and a needed-by date. The team being waited on accepts with a promised date or declines with a reason, can change its answer later, and the waiting team sees it. A dependency past its promised date turns red. Leadership → Dependencies puts every team's open dependencies and impediments on one board in agenda order (unanswered requests, then overdue, then the rest), with a notes field for decisions made in the meeting. Leadership → Epics groups delivery by epic or feature across teams, when exports include an Epic, Epic Link or Parent column.

### Run-the-business teams

Teams that also run support lose time to incidents and support work that never becomes a story. Set an unplanned work reserve per team (for example 20%) and it comes off capacity before planning. Log what actually came in under Dashboard → Unplanned work; Headroom compares it with the reserve and suggests a better figure after a few sprints.

### Trustworthy numbers

The Dashboard and each team card on the Leadership tab show how old the story data is, and warn once it's 2 working days old. Team health asks whether the people-time left can cover the open work at the team's usual delivery rate, rather than comparing against a straight-line burndown, and it doesn't judge the first 30% of a sprint. Every change is recorded with the name of whoever made it (Settings → You), including who approved each mid-sprint addition.

### Privacy for leadership

By default the Leadership tab and the downloaded report show hours off and counts, not the names of people who are off or over capacity. Per-person say/do stays on the team's own Trends page. Settings → What leadership sees can show names.

### Sizing your way

Teams that tie points to hours set hours per point. Teams that size stories relatively choose relative points, and Headroom learns points per focus hour from their finished sprints.

### Sprint goals, retro and planning

At the sprint review, record whether the sprint met its goal: met, partly or not met. Leadership sees goals met per team, which says more than points do. The Retro tab opens with the sprint's facts (points done, time off, scope added, flags) and keeps a list of retro actions with owners. Actions belong to the team rather than a sprint, so they stay open until someone closes them, and anything open for two sprints or more shows in red on the Leadership tab.

Plan next sprint shows the next sprint's capacity from leave already marked, a recommended commit (capacity times your recent say/do, capped at the velocity forecast), the stories likely to carry over, and the open retro actions to plan in.

### Help built in

The Help tab has a getting-started guide, a searchable glossary of every term, each calculation written out with examples that use your own settings, how sharing and updates work, and answers to common questions.

### Suggested retro actions

Before the retro, the Retro tab reads the sprint's data and suggests up to five actions, each with the evidence behind it: too much left open, over-planning, work added without approval, stories too big or carried over, work finishing late in the sprint, slow impediments, missed dependencies, unplanned work above the reserve, uneven load, missed goals, falling say/do, heavy absence and old retro actions. Suggestions describe patterns and never name a team member; the only names they show are requesters from outside the team and outside parties you typed yourself, such as "Network team". The team adds the ones it agrees with as retro actions, and Headroom shows whether the number behind each one improved, comparing the sprint it came from with the most recent finished sprint since.

### Charts

Burndown and burnup for the current sprint (the burnup shows scope added mid-sprint). Across sprints: velocity against commitment and capacity, predictability, scope change and spillover.

## Get started

1. Download `Headroom.html` from the [latest release](https://github.com/sameerkinger/headroom/releases/latest) and open it in Chrome or Edge. Firefox and Safari work too, without shared files.
2. Headroom asks where your team's data should live:
   - **Just me, on this computer:** data stays in this browser.
   - **Start a shared file for my team:** Headroom creates `headroom-team.json` in a folder you pick. Use a OneDrive folder, or a SharePoint library synced to your computer (open the library, click Sync or Add shortcut to My files).
   - **Join my team's shared file:** pick the file a colleague created.
   - **Look around first:** three made-up teams to explore.
3. Create a sprint (start date and length in working days).
4. Export your stories and paste them under Stories. On the first paste, everyone in Assigned to is offered as your team, ticked. Untick anyone who isn't on it and import.
5. Under Team and leave, fill in each person's role and % on the team (people without a role are flagged), add anyone the export didn't name, and mark known leave.

### Exporting stories

Headroom reads CSV, or rows copied straight out of Excel. It recognises the column names from these tools and lets you match any other columns by hand.

| Tool | Columns to include |
|---|---|
| ServiceNow (Agile) | Number, Short description, Assigned to, Points, State, Sprint, Closed, Updated, Created, Opened by |
| Jira | Issue key, Summary, Assignee, Story Points, Status, Sprint, Resolved, Updated, Created, Reporter |
| Azure DevOps | ID, Title, Assigned To, Story Points, State, Iteration Path, Closed Date, Changed Date, Created Date, Created By |

Include the closed date and "Opened by" if you can. With it, one paste rebuilds the whole burndown. Without it, Headroom builds the burndown from each paste. Either way, pasting daily is what catches removed and re-estimated stories.

If an export spells a name differently from your team list ("Rao, Ananya" or a user ID), add that spelling under "Other names in exports" on the Team page.

**Add an Export date column.** After you pull the report, add a column called *Export date* and put the day you pulled it on every row. Headroom reads it and treats the stories as that day's data, so an export pulled on the sprint's first day counts as day one, even if you paste it later. Without the column, set "This export was taken on" before importing. An export older than the last one you pasted only fills in that day on the burndown. It never replaces the newer stories.

**Custom fields.** If points come from a drop-down, labels with a number in them, such as "Med (4)" or "High - 8", are read as that number. For labels without one, add them under Settings → States → Point labels, for example `Large=13; XL=21`. Headroom lists any value it still can't read before you import. It's often easiest to fix those in Excel before pasting. A story counts as blocked when its state is listed under Settings → States → Blocked, or when a "Blocked" (ServiceNow, Azure DevOps) or "Flagged" (Jira) column is set.

**One export for several teams.** If the export covers several modules or teams (for example ITSM and ITOM), include a column for it, such as *Module* or *Assignment group*. Paste the same export into each team's sprint and pick that team's module. Headroom remembers the choice for next time.

## How capacity is counted

```
capacity hours = working days in the sprint (minus holidays)
               × day value (1 for working, 0.5 for half day, 0 for a day off)
               × focus hours per day
               × % on this team
               − team event hours − Scrum event hours (if set)
capacity points = capacity hours ÷ hours per point
```

The defaults are 6 focus hours a day and 4 hours per point, so a full 10-day sprint is 15 points per person. Change both under Settings.

## Sharing with your team

Headroom has no server, so a team shares it through one data file in a folder everyone can reach: OneDrive, SharePoint, Google Drive for desktop, Dropbox or a network share.

1. One person opens Settings → Share with your team → Create shared file, and saves `headroom-team.json` in the team's synced folder.
2. Everyone else opens their own copy of Headroom and chooses Open shared file, then picks that file. The browser asks once for permission to edit it.
3. After a browser restart, click Reconnect in the header.

From then on each copy checks the file every 15 seconds and when the window gets focus. A day off, an approval or a new paste from one person reaches everyone else once the folder has synced, usually within a minute. Each person keeps their own selected team and sprint.

Changes merge field by field, so two people editing different things never overwrite each other. If two people change the same value before either has synced, the later save wins. Sharing needs Chrome or Edge on a computer; other browsers can still use Headroom on their own. Anyone with access to the folder can read the file, so set the folder's permissions to match who should see the team's leave records.

### One owner for the whole team

Many teams don't want everyone editing. In that case the Scrum Master owns the data and the rest of the team only looks.

1. The owner creates the shared file as above. Give the owner and one deputy edit rights on the folder, so leave still gets recorded when the owner is out.
2. Give everyone else read access only.
3. Team members open Headroom, choose View teams (read-only) and pick the file. They land on the team's Dashboard and can open the calendar, Stories, Trends and My sprint, where they see their own stories, load and leave. Every edit control is hidden, and the page says who to message to change something. The name comes from whoever updates the file most.

Viewing never writes to the file and keeps no team data in the viewer's browser. If the team later moves to everyone entering their own leave, change the folder permissions and have people choose Join my team's shared file instead. The data stays as it is.

## One file per team, and a view across teams

Each team keeps its own file in a folder only that team can open, so a team's leave records stay with that team. Leaders, Scrum of Scrums and teams that depend on each other add other teams' files read-only (Settings → Other teams' files, or "I lead several teams" on the first screen). Those teams then appear on the Leadership tab, in Dependencies, Epics and Risks, and in the downloaded report. Headroom never writes to a watched file.

Dependencies work across files. A team raises a wait on a team it watches; that team sees the request if it watches the first team's file, and answers it in its own file. Leadership shows people's names only if both the viewer's copy and the team's own file allow it.

One shared file for several teams still works and is simpler, but then everyone with the file sees every team's data.

## Several companies on one program

**People who work in more than one team.** On Team and leave, pick the other team under "Move to…" and choose **Also add**. The person stays in this team and joins the other, with their usual % split between the two. Adjust the split so it adds up to what they really give each team. Headroom shows the total across teams and warns above 100%, so capacity isn't counted twice. **Move** does the same but archives them here, keeping their history. Sprints that have already finished keep the % the person had at the time.

**Starting with one big group.** If teams aren't decided yet, you can start with one team for the whole program and fill in each person's company. Leadership → Companies works straight away. When the modules become teams, create them, use Also add or Move for each person, and paste each team's module from the export.

When people from different companies (vendors or partners) work on the same program, add each person's company under Team and leave. Leadership → Companies then shows, per company and across all teams: promised hours against hours available after leave, spare capacity now, say/do and spillover over the last three ended sprints, the share of finished work closed in the last 20% of the sprint, and open blockers. It shows company totals only (companies with fewer than 3 people are grouped so no row describes individuals), and it doesn't compare velocity: ratios are worked out inside each team in its own points, then averaged, and spare capacity is in hours. Treat the numbers as prompts for a conversation, not a scorecard.

## People and teams who leave

Archive is the everyday choice: an archived person drops out of new sprints but their past leave, stories and numbers stay, and an archived team leaves the header, the Leadership tab, dependencies and the report while its sprints, KPIs and retro history stay. Open an archived team from Team and leave → Scrum teams to look back or restore it.

When something has to go for good, you can delete it. Deleting a person or a team asks you to type the name first, then removes them everywhere in this browser's data, including their name in the change history and the pre-update copy. Stories from the export stay, unassigned. Blockers, retro actions, unplanned work entries, team events, sprints, the change history and the pre-update copy can each be deleted too, and Settings → Erase everything removes every trace Headroom keeps in the browser. Backups you downloaded earlier aren't touched, so delete those yourself if needed.

## Holidays

Settings ships with India's 2027 central government gazetted holidays (DoPT list) and Christmas 2026. Office and state holidays differ, so edit the list to match yours. Each line is a date and a name, such as `2027-01-26 Republic Day`. Teams in other countries can replace the list with their own.

When some people follow different holidays, for example a vendor's office in another state, add a calendar under Settings → Holiday calendars for other locations. "Start from the default list" copies the main list for you to edit. Then pick the calendar for those people under Team and leave → Holidays. Their capacity uses their own holidays, the calendar greys out their holidays only, and the Available row counts each day against the people who are working that day.

## Colours

Settings → Colours sets five colours: primary, soft, alert, good and secondary. The default palette is #6367FF, #FFDBFD, #810B38, #005461 and #5A9CB5, and two other presets are included. Enter your brand's hex codes and the whole app follows, charts included. Where a brand colour is too light or too dark to read as text, Headroom shifts its shade just enough to keep WCAG AA contrast (4.5:1 for text, 3:1 for bars and lines), in light and dark mode.

## Leadership report

The Leadership tab has a Download report button. It saves a single HTML file with the team cards, the comparison table and charts, and the cross-team risks, as of that moment. The file has no scripts and no data beyond what is on screen, so it can go out by email or onto a SharePoint page, and opens in any browser.

## POD map

Leadership → PODs opens with a map: one box per POD with its people (names only where every team involved allows them, otherwise roles with counts) and arrows for time given to another POD. Solid arrows are planned as a % on that team; dashed ones come from stories that show help nobody planned. The table and cards under the map list the same flows as text.

## Excel export

Download Excel, on the Dashboard and on Leadership, saves a spreadsheet: a summary of the sprint, capacity, the stories, and one row per team when Leadership is on. It's a snapshot. Changes made in Excel don't come back into Headroom.

It follows your privacy setting. With names hidden, the file has no names: people are grouped by role, and a role with fewer than three people is folded in, so no row describes one or two people. Story titles go through the same name filter as the rest of Headroom. Stand-ups appear only as a count.

## Your data

Headroom stores everything in your browser's local storage. Clearing browser data, or opening the file in a different browser or on another computer, starts empty. Use Settings → Download backup to keep a copy, and Restore from backup to load it anywhere.

Availability records are personal data. Headroom keeps only whether someone is working, never the reason, so it holds no health information. In India the Digital Personal Data Protection Act still applies to the rest: agree with your HR team what you record, and remember that anyone who can open your browser profile or the shared folder can read the data.

Exports from work tools can contain names and internal details. Check your organisation's policy before keeping them on a personal device, and don't commit real exports to a public repository.

## Security

Headroom makes no network requests, and its Content-Security-Policy blocks them: the page can only run its own script, identified by a hash, and can't load or send anything. Everything loaded from the browser, a backup or another team's file is validated and size-limited, and every value shown is escaped, so a tampered file can't run code. The downloaded leadership report contains no script at all.

One gap is outside Headroom's control. In Chrome and Edge, every page opened from a file on your computer shares one storage area, so another HTML file you open from disk could read Headroom's data. Settings → "Will Headroom work here?" tells you when this applies. To close it, ask IT to host Headroom on an internal web address, or turn on the passphrase lock under Settings → Your data. With the lock on, Headroom encrypts what it keeps in the browser and asks for the passphrase each time you open it. If you forget the passphrase, the data in that browser can't be recovered, so keep a backup or a shared file. The [security fact sheet](security.md#passphrase-lock) lists what the lock covers and what it doesn't.

## Updating to a new version

Your data is never stored inside `Headroom.html`. It lives in your browser's storage, or in the shared file if your team uses one. To update:

1. Download the new `Headroom.html` from the latest release (Settings → About has a link). Versions before 2.1.1 were called `index.html`; you can delete the old file once the new one opens with your data.
2. Put it where the old one was, replacing it, and open it in the same browser. If you use the online copy at sameerkinger.github.io/headroom, just reload the page.

Headroom notices the new version, shows what changed, and keeps a copy of your data from before the update under Settings → About, where you can download it. Older data formats are converted on first open.

Two cautions. In Chrome and Edge, every copy you open from your own computer shares the same storage, so the new file finds your data wherever you save it. A different browser, or the hosted copy instead of a downloaded file, starts empty; use Settings → Download backup and Restore from backup to move data. And if your team shares a file, everyone should update within a day or so. A copy older than the data it opens switches to read-only and asks for the update, so it can't damage data written by a newer version.

For contributors: new features should only add fields. If the saved data must change shape, raise `DATA_VERSION` and add a migration step in `wrap()`, so older data upgrades on first open.


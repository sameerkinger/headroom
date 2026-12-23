/* ---------- help ---------- */
const GLOSSARY=[
 ["% on team","The share of a person's working time that belongs to this team, for example 80% when they also support another team. Set a usual value on the Team page and override it for one sprint on the team calendar."],
 ["Added mid-sprint","A story that wasn't in the commitment. Headroom shows when it appeared and who opened it, and asks for an approval."],
 ["Approval","Your record that a mid-sprint addition was agreed. Exports have no approval field, so it lives in Headroom: Approved, Not approved or Not recorded. Only Approved counts as approved."],
 ["Archive (a person)","Hides someone who left the team from new sprints while keeping their leave, stories and numbers in past sprints. Restore brings them back."],
 ["Archive (a team)","Takes a team out of the header, Leadership, dependencies and the report while keeping its sprints, leave, KPIs and retro history. Open it from Team and leave → Scrum teams to look back or restore it."],
 ["At risk, off track, on track","A team's health on the Leadership tab: whether the people-time left can cover the open work at the team's usual rate, plus people over capacity, unapproved additions, load, recent say/do, data age, overdue blockers and unplanned work. A team whose sprint has ended shows Sprint ended instead. The rules are under Calculations."],
 ["Hours off","Focus hours lost to days off and half days. Headroom records only whether someone is working, never why they're off."],
 ["Backup","A file with all your teams, sprints and settings. Download it from Settings and restore it on another computer or browser."],
 ["Burndown","The chart of points still to do on each day of the sprint, against an ideal straight line from the commitment to zero."],
 ["Burnup","Two lines: total scope and points done. When the scope line rises, work was added mid-sprint. When the lines meet, everything planned is done."],
 ["Blocker","Anything stopping work: an impediment inside the team, or a wait on another team or someone outside. Raised under Dashboard → Blockers."],
 ["Capacity","The time a person or team has for sprint work, in focus hours and in points, after leave, holidays, team events, the unplanned work reserve and their % on team."],
 ["Stand-up","Dashboard → Stand-up. A 15-minute timer with a fair share per person, and a quick record of each story: done, next, and any blocker. Blockers raised there become real blockers. Notes stay with the team; leadership sees blockers only. Run it by person or by story (walk the board, closest to done first)."],
 ["Product Owner view","Dashboard → Product Owner: whether the sprint goal is safe, mid-sprint additions waiting for a yes (approve in one click), progress by epic, and stories at risk of carrying over."],
 ["Keeping data","Settings → Keeping data: after 6, 12 or 24 months, finished sprints keep only each person's number of days off and half days. Capacity and trends still add up; which day someone was off is gone."],
 ["Availability","Headroom records whether someone is working, on a half day or off. It never records why someone is off."],
 ["Features","Settings → Features switches modules on or off: stand-up, developers and testers, retro suggestions, unplanned work, leadership view, dependencies, companies and epics. Off only hides a module; its data stays."],
 ["Setup guide","Three steps on first use: your team and sizing, the features you need, and the next steps. Run it again from Settings → Features."],
 ["Change history","A record of who changed what and when, kept with the data so everyone sharing a file sees it. Names come from Settings → You."],
 ["Carried over, spillover","A story still open when its sprint ended. If it appears in a later sprint, it's flagged as carried over, with how many sprints it has been through."],
 ["Confirmed leave","Each person's yes that their leave for a sprint is right, given under My sprint (or by the Scrum Master on the calendar). Today lists who hasn't confirmed, so capacity rests on checked leave instead of a spreadsheet."],
 ["Commitment, committed","The stories the team took on at sprint planning. Headroom takes them from the first paste of a sprint (or from the Created date when the first paste comes later). Reset commitment in the sprint settings if you pasted before planning was final. A committed story taken out or cancelled mid-sprint stays in the commitment, so say/do is measured against what was planned; a story that moves to another team with its person counts in that team. Settings → Health rules can switch this to count only what is left."],
 ["Data format","The version of the saved data's structure. A copy of Headroom older than the data it opens switches to read-only so it can't damage it."],
 ["Availability","On the team calendar: ✓ available, ½ half day, ✕ not available (for any reason), · not marked, which counts as available. Grey days are public holidays."],
 ["Daily paste","Pasting the stories export once each sprint day. Headroom keeps a record per day (Day 1, Day 2 …), which builds the burndown, scope changes and test queue, and shows any missed day."],
 ["Data age","Working days since stories were last pasted for the current sprint. From 2 days the Dashboard warns and the team counts as at risk."],
 ["Dependency","A wait on another team or on someone outside, with an owner and a needed-by date. Shown on both teams' Blockers tabs and on Leadership → Dependencies."],
 ["Done","A story whose state is in the Count as done list (Settings) and that was finished on or before the sprint's last day."],
 ["Epic or feature","The parent of a story, from the Epic, Epic Link or Parent column. Leadership → Epics groups delivery by it across teams."],
 ["Focus factor","Points done turned back into hours, divided by capacity hours. Under 100% means estimates ran over or time went on unplanned work."],
 ["Focus hours","Hours per working day that go to sprint work after meetings, email and interruptions. Default 6."],
 ["Forecast","The range of points the team is likely to finish next sprint: average velocity plus or minus one standard deviation."],
 ["Holidays","Public holidays from Settings. They don't count as working days. The list starts with India's 2027 central government gazetted holidays; edit it for your office."],
 ["Hours per point","How many focus hours one story point stands for. Default 4, so a full 10-day sprint is 15 points per person."],
 ["Impediment","Something inside the team's world that stops work, such as a broken test environment. Red after 2 working days."],
 ["Ideal line","The straight line on the burndown from committed points on day one to zero on the last day."],
 ["Leadership report","A read-only HTML file of the Leadership tab, made with Download report, to email or post."],
 ["My sprint","The tab for each team member: their stories, load against capacity, their own leave for this sprint and the next, and what they own to follow up."],
 ["Needs attention","The flags list: no points, too big, stale, carried over, added mid-sprint, unassigned and not on team."],
 ["Not counted","Stories whose state is in the Don't count at all list (cancelled, removed). They're ignored everywhere."],
 ["Opened by","Who created the story in your Scrum tool (Reporter in Jira, Created By in Azure DevOps). It isn't always the person who pulled it into the sprint."],
 ["Over capacity","During a sprint: open points are more than the time left for that person. Before or after a sprint: planned points are more than capacity."],
 ["Planned","Points of every counted story in the sprint, committed or added, assigned or not."],
 ["Pre-update copy","The copy of your data Headroom keeps from before the last update. Download it from Settings → About."],
 ["Promised date","The date a team gives when it accepts another team's dependency. Past that date the dependency turns red."],
 ["Projected shortfall","The share of planned work that the people-time left can't cover at the team's usual delivery rate. It drives team health. Shown as \"may not finish\"."],
 ["Re-estimated","A story whose points changed between two pastes during the sprint."],
 ["Recommended commit","How many points to plan for the next sprint: the safe commit, capped at the top of the velocity forecast."],
 ["Relative points","A sizing mode for teams that don't tie points to hours. Headroom learns points per focus hour from the team's finished sprints."],
 ["Removed","A story that was open in one paste and missing or cancelled in the next."],
 ["Reserve (unplanned work)","The share of focus hours set aside for incidents and support work, set per team on the Team and leave page. It comes off capacity before planning."],
 ["Retro action","Something the team agreed to change. It stays open until someone marks it done, whichever sprint that happens in."],
 ["Safe commit","Capacity multiplied by your recent say/do ratio: the amount you have actually tended to finish."],
 ["Say/do ratio","Of the points the team committed to, the share it finished by the end of the sprint. Points added mid-sprint don't count either way."],
 ["Scope change","Points added, removed or re-estimated after the sprint started, shown as a share of the commitment."],
 ["Shared file","One JSON file in a OneDrive, SharePoint or other synced folder that every team member's Headroom reads and writes, so everyone sees the same data. Recommended: one file per team."],
 ["Watched file","Another team's shared file that this copy reads but never writes. Its teams show on the Leadership tab and in dependencies. Added under Settings → Other teams' files."],
 ["Spare bandwidth","Time people have left after their open work. Shown for the days left during a sprint."],
 ["Spillover rate","Points left open at sprint end divided by all planned points."],
 ["Sprint goal met","Recorded at the sprint review: met, partly met or not met. Leadership sees goals met per team."],
 ["Stale","An open story with no update in the export for the number of working days set in Settings (default 3)."],
 ["Story points","Your team's size estimate. Points mean different things in different teams, so the Leadership tab compares percentages, not points."],
 ["Suggested retro actions","Actions Headroom proposes on the Retro tab from the sprint's own data, each with the evidence behind it. They describe patterns, never individuals. Add the ones the team agrees with; an action added this way remembers its starting number so later sprints show whether it helped."],
 ["Suggested moves","Stories Headroom suggests moving from someone over capacity to someone with time to spare. It prefers stories not yet started. Make the change in your Scrum tool."],
 ["Team event","A workshop, town hall or offsite that takes hours from everyone on one day."],
 ["Today","The first Dashboard tab: the Scrum Master's morning checklist of today's paste, unconfirmed leave, who is out, approvals, requests from other teams, overdue blockers, overload, the test queue and the coming review."],
 ["Too big","A story with more points than half of one person's full sprint."],
 ["Team calendar","The sprint's team calendar, at the top of Dashboard → Capacity and on Team and leave. Pick a status and tap days, or use Not available today. The Available row shows how many people are in each day."],
 ["Unapproved","A mid-sprint addition without an Approved status."],
 ["Unassigned, not on team","A story with no owner, or whose owner's name isn't in the team list. Add the person, or add the spelling under Other names in exports."],
 ["Unplanned work","Incidents, support requests and other work that took time but isn't a story. Logged in hours under Dashboard → Unplanned work and compared with the reserve."],
 ["Velocity","Points done per finished sprint."],
 ["Waiting for test","Open stories whose state is in Settings → States → Waiting for or in test. Compared with the time QA people have left."],
 ["Working day","A day in the working week (Settings) that isn't a public holiday."]];
/* Help tab: getting started, glossary, calculations, sharing and questions */
function viewHelp(){const st=S.settings,full=st.sprintDays*st.focusHours,fullP=full/st.hoursPerPoint;let h=`<div class="help">`;
 h+=subnav("help",[["start","Getting started"],["glossary","Glossary"],["calc","Calculations"],["share","Sharing and updates"],["faq","Questions"]]);
 const F=t=>`<div class="f">${t}</div>`;
 if(sub.help==="glossary"){h+=`<div class="card"><h2>Glossary</h2><div class="row"><label for="helpQ" class="sr">Search the glossary</label><input id="helpQ" type="search" placeholder="Search, such as say/do" style="min-width:260px"><span class="muted small-t" id="helpN" aria-live="polite">${GLOSSARY.length} terms</span></div>
  <dl class="gl">${GLOSSARY.map(([t,d])=>`<div class="gl-item"><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl></div>`;}
 else if(sub.help==="calc"){h+=`<div class="card"><h2>Calculations</h2><p>Every number in Headroom comes from these rules. Examples use your current settings: ${fmt(st.focusHours)} focus hours a day, ${fmt(st.hoursPerPoint)} hours per point, ${st.sprintDays}-day sprints.</p>
  <h3>Capacity</h3><p>Each working day has a value: 1 for available (or not marked), 0.5 for a half day, 0 for not available. Weekends and public holidays aren't working days.</p>
  ${F("capacity hours = (sum over working days of (day value × focus hours − team event hours that day)\n                  × % on team\n                  − Scrum event hours × % on team × (days available ÷ working days))\n               × (1 − unplanned work reserve)\ncapacity points = capacity hours × points per hour")}
  <p>Points per hour is 1 ÷ hours per point (${fmt(st.hoursPerPoint)}) when points stand for hours. In relative mode it's learned from the team's last 6 finished sprints: points done ÷ capacity hours${st.estimation==="relative"?", currently "+fmt(pointsPerHour()*st.focusHours*st.sprintDays)+" points per full person-sprint for the selected team":""}.</p>
  <p>Example: a full sprint at 100% is ${st.sprintDays} × ${fmt(st.focusHours)} h = ${fmt(full)} h, which is ${fmt(fullP)} points. One day off takes off ${fmt(st.focusHours)} h, leaving ${fmt(full-st.focusHours)} h or ${fmt((full-st.focusHours)/st.hoursPerPoint)} points. At 80% on team the full sprint is ${fmt(fullP*0.8)} points.</p>
  <p>During a sprint, "time left" uses the same rule from today to the last day.</p>
  <h3>Load</h3>${F("planned = points of all counted stories in the sprint\nload % = a person's assigned points ÷ their capacity points")}
  <p>Bars turn red above 100% and green below 70%. During a sprint, someone is over capacity when their open points exceed their time left by more than half a point. Spare bandwidth adds up everyone's time left beyond their open work.</p>
  <h3>Commitment and done</h3><p>The commitment is the stories in the first paste of the sprint. If that paste comes after the sprint started and the export has a Created column, stories created after the start date count as added instead. A story is done when its state is in the done list and it was finished (Closed date, or the day a paste first showed it done) on or before the sprint's last day.</p>
  <h3>Say/do and safe commit</h3>${F("say/do = committed points done ÷ committed points\ncommitted points = committed stories still in the sprint + committed stories taken out or cancelled since\nsafe commit = capacity × average say/do of the last 3 finished sprints (at most 100%)")}
  <p>Example: committed 60, finished 48 of them: say/do is 80%. With 75 points of capacity, the safe commit is 60.</p>
  <h3>Velocity, forecast and recommended commit</h3>${F("velocity = points done in a finished sprint\nforecast = average velocity of the last 6 finished sprints ± one standard deviation\nrecommended commit = the lower of the safe commit and the top of the forecast")}
  <p>Before there's history, the recommendation is average velocity, or 80% of capacity when there's no finished sprint yet.</p>
  <h3>Spillover</h3>${F("spillover = points still open when the sprint ended\nspillover rate = spillover ÷ all planned points")}
  <h3>Scope change</h3>${F("scope added % = points of stories not in the commitment ÷ committed points\nunapproved = added stories not marked Approved")}
  <p>Removed and re-estimated stories are found by comparing each paste with the one before, so they need at least two pastes during the sprint.</p>
  <h3>Burndown and burnup</h3>${F("scope on a day = points of stories in the sprint by that day\ndone on a day = points of stories finished by that day\nremaining = scope − done\nideal = committed points falling in a straight line to 0 on the last working day")}
  <h3>Focus factor</h3>${F("focus factor = points done × hours per point ÷ capacity hours")}
  <p>Example: 48 points done × ${fmt(st.hoursPerPoint)} h = ${fmt(48*st.hoursPerPoint)} h, against ${fmt(full*6)} capacity hours for 6 people: ${pctTxt(48*st.hoursPerPoint/(full*6))}.</p>
  <h3>Flags</h3><ul><li>Too big: more than half a person's full sprint, which is ${fmt(st.sprintDays*st.focusHours*pointsPerHour()/2)} points for the selected team.</li><li>Stale: open, and in the same state for ${st.staleDays} or more working days of this sprint. The count starts when the state last changed between your pastes, and never before the sprint started, so a story pulled in from an old backlog starts at zero.</li><li>Data out of date: the sprint is running and stories were last pasted 2 or more working days ago.</li><li>Carried over: open, and the same story ID was in an earlier sprint.</li></ul>
  <h3>Team health (Leadership)</h3>${F("delivery rate = average say/do of the last 3 sprints, kept between 50% and 100% (85% with no history)\nprojected shortfall = (open points − time-left capacity in points × delivery rate) ÷ planned points")}
  <p>This asks whether the people-time left can cover the open work, so a team that closes stories late in the sprint isn't flagged on day 5. During the first 30% of a sprint (at least 2 days) the shortfall isn't judged, only the plan.</p>
  <ul><li>Off track: projected shortfall over ${RL().offShort}%.</li><li>At risk: shortfall over ${RL().riskShort}%, anyone over capacity, any unapproved addition, planned above ${RL().loadBad}% of capacity, say/do under ${RL().sdBad}% over the last 3 sprints, stories last pasted 2 or more working days ago, an overdue blocker, unplanned work more than 20% above the reserve (or over 10% of capacity with no reserve), or planned work with no capacity at all (off track).</li><li>On track: none of these.</li></ul><p>These numbers are your health rules. Change them in Settings → Health rules, or let Headroom suggest them from your last sprints.</p>
  <h3>Developers, QA and the test queue</h3><p>People whose Role contains QA, test or quality count as QA; everyone else counts as a developer. QA time left is QA capacity from today to the sprint's end. The queue by day comes from each day's paste. Headroom warns when the points waiting for test exceed QA's time left.</p>
  <h3>Today</h3><p>Today's paste is missing until a paste is made that day. Leave counts as confirmed once the person (or the Scrum Master for them) confirms for that sprint. If someone else later changes that person's planned leave or half days, the confirmation is reopened so they check again; the next sprint's confirmations appear from 5 working days before it starts. The review reminder appears in the last 2 working days.</p>
  <h3>Unplanned work</h3>${F("reserved hours = team focus hours before the reserve × reserve %\nsuggested reserve = average logged unplanned hours of the last 3 sprints ÷ their focus hours")}
  <p>Headroom suggests a new reserve when the two differ by 5 points or more.</p>
  <h3>Blockers</h3><p>Age is counted in working days from the day a blocker was raised. An impediment is overdue after 2 working days; a dependency is overdue after its needed-by date, or after the date the other team promised when it accepted.</p>
  <h3>Suggested retro actions</h3><p>Each rule looks at the selected sprint. Red means the pattern is strong.</p><ul>
   <li>Spillover: more than 15% of planned points open at the end (strong above 25%). Suggests the safe commit.</li>
   <li>Over-planned: planned above 105% of capacity (strong above 125%).</li>
   <li>Scope: more than 10% added after the start, or any addition without approval (strong when both). Names who opened most of it only when no word of that name, user ID or email matches anyone on any team; team members are never named.</li>
   <li>Churn: removed points plus re-estimate changes of at least 5 points or 10% of the commitment.</li>
   <li>Repeat spillover: open stories that were in an earlier sprint (strong above 2).</li>
   <li>Too big and unestimated stories, as in the flags.</li>
   <li>Late finishing: at least half of the finished points (5 or more) closed in the last 20% of the sprint. Uses only the Closed dates from your export.</li>
   <li>Stale: 3 or more open stories in the same state for the stale period.</li>
   <li>Impediments open more than 2 working days (strong for 2 or more), and dependencies past their needed-by date.</li>
   <li>Unplanned work above 120% of the reserve, over 10% of focus hours with no reserve, or under half the reserve in a finished sprint.</li>
   <li>Uneven load: someone above 130% of capacity while someone else is under 60%.</li>
   <li>Goals: not fully met two sprints running (strong), or no goal set.</li>
   <li>Say/do falling three finished sprints in a row.</li>
   <li>Absence above 20% of the team's time.</li>
   <li>Retro actions open for 2 or more sprints.</li></ul>
  <p>When an action is added from a suggestion, Headroom takes the number behind it from the sprint it came from, once that sprint has ended (for example spillover 27%), and compares it with the most recent finished sprint since, marked better, worse or about the same. Late finishing needs a Closed column in the export. Over-planning is measured as planned points against capacity.</p>
  <h3>Retro actions</h3><p>An action's age is the number of sprints that have started since the sprint it was raised in. Two or more shows in red and on Leadership → Risks.</p>
  <h3>Red values on Trends</h3><p>Say/do under ${RL().sdBad}%, spillover over ${RL().spillBad}% (your health rules in Settings), scope added over 10% of the commitment, or any unapproved additions. They're starting points; agree your own with the team.</p></div>`;}
 else if(sub.help==="share"){h+=`<div class="card"><h2>One file per team (recommended)</h2><p>Each team keeps its own file in a folder only that team can open. Leaders, Scrum of Scrums and teams that depend on each other add other teams' files read-only under Settings → Other teams' files (or choose View teams (read-only) on the first screen). Their teams then appear on the Leadership tab, in Dependencies, Epics and Risks, and in the report. Headroom never writes to a watched file.</p>
  <p>Dependencies work across files. When a team raises a wait on a team it watches, that team sees the request if it watches the first team's file, and its answer (accept with a promised date, or decline with a reason) is saved in its own file. The waiting team sees the answer through its own watch. Watched files are re-read every 30 seconds.</p>
  <p>Leadership shows names only if both the viewer's copy and the team's own file allow it in Settings → What leadership sees. One file for several teams also works: start a shared file and add more teams to it.</p></div>
  <div class="card"><h2>One owner for the whole team</h2><p>If the Scrum Master keeps the team's data and nobody else should edit it:</p><ol><li>The owner creates the shared file. The owner and one deputy get edit rights on the folder, so leave still gets recorded when the owner is away.</li><li>Everyone else gets read access only.</li><li>Team members choose View teams (read-only) on the first screen, or Settings → Other teams' files, and pick the file.</li></ol>
  <p>Viewers land on the team's Dashboard and can open the calendar, Stories, Trends and My sprint (their own stories, load and leave). Edit controls are hidden, and the page names the person to ask, taken from whoever updates the file most. Viewing never writes to the file and stores no team data in the viewer's browser. To move to everyone entering their own leave later, change the folder permissions and have people choose Join my team's shared file.</p></div>
  <div class="card"><h2>Sharing with your team</h2><ol><li>One person opens Settings → Share with your team → Create shared file, and saves it in a OneDrive, SharePoint or other synced folder the team can open.</li><li>Everyone else chooses Open shared file and picks that file. Chrome or Edge asks once for permission to edit it.</li><li>After a browser restart, click Reconnect next to the Headroom title.</li></ol>
  <p>Each copy checks the file every 15 seconds and when its window gets focus. Changes from others appear once the folder has synced, usually within a minute. Everyone keeps their own selected team and sprint. Changes merge field by field; if two people change the same value before either has synced, the later save wins.</p>
  <p>Sharing needs Chrome or Edge on a computer. While a computer is connected, Erase everything, Load sample data and Restore are blocked, because they would change everyone's data. Anyone with access to the folder can read the file, including leave records, so set folder permissions on purpose.</p></div>
  <div class="card"><h2>Updating Headroom</h2><p>Your data isn't stored in Headroom.html, so updating doesn't touch it.</p><ol><li>Download the new Headroom.html.</li><li>Put it where the old one was and open it in the same browser.</li></ol>
  <p>The new version shows what changed, converts older data if needed and keeps a copy of your data from before the update (Settings → About). A copy of Headroom older than the data it opens goes read-only until it's updated, so teams sharing a file should all update within a day or so.</p>
  <p>Browsers keep data per location: opening the file from another folder or in another browser starts empty. Use Download backup and Restore from backup to move data.</p></div>
  <div class="card"><h2>Your data</h2><p>Headroom makes no network calls and has no tracking or accounts. Data stays in this browser, or in your shared file. Exports from work tools can contain names and internal details, so check your organisation's policy before keeping them on a personal device.</p></div>`;}
 else if(sub.help==="faq"){const Q=[["Why is someone's capacity lower than I expected?","Check their leave on the grid, their % on team (Team page and the % this sprint column), holidays in the sprint and any team events. Help → Calculations shows the formula."],
  ["A name in my export isn't matched to anyone.","Add the person on the Team page, or add the export's spelling (such as \"Rao, Ananya\" or a user ID) under Other names in exports. Already pasted stories update straight away."],
  ["The burndown is flat or jumps.","Without a Closed column, Headroom only learns that a story is done when you paste. Add the Closed column to your export, or paste daily. A jump up means stories were added."],
  ["Every story shows as added mid-sprint.","The commitment was set from a different paste. Open New sprint → Edit and use Reset commitment to current stories."],
  ["Why doesn't Leadership compare velocity between teams?","Points are sized differently in each team, so 30 points in one team and 30 in another aren't the same amount of work. Percentages (say/do, spillover, load) compare fairly."],
  ["Can I use Jira or Azure DevOps?","Yes. The Stories tab recognises their column names, and you can match any column by hand."],
  ["Headroom says it's read-only.","The data was saved by a newer version. Download the latest Headroom.html and open that."],
  ["I see a sync problem next to the title.","Hover over it for the reason. Usually OneDrive is still syncing or the file moved. Use Sync now in Settings, or Reconnect."],
  ["Why does a team show at risk when nothing changed?","Check the reasons under its card. A common one is stories last pasted 2 or more working days ago: the numbers may be out of date, so paste a fresh export."],
  ["How do we run Scrum of Scrums with this?","Each team raises blockers and waits on other teams under Dashboard → Blockers. In the meeting, open Leadership → Dependencies: go through anything red first, then new dependencies, and agree an owner and a needed-by date for each."],
  ["We have many teams. One file or one per team?","One per team, each in a folder only that team can open. Leaders and Scrum of Scrums watch all the files read-only, and each team watches the files of teams it depends on. One file for all teams is simpler, but then everyone can see every team's leave."],
  ["Does Headroom record why someone is off?","No. It records only availability: working, half day or off. Leadership sees hours off and counts of people over capacity, and names only if you turn that on in Settings → What leadership sees."],
  ["Can people mark leave from their phone?","Phones can open Headroom but can't join a shared file. Ask people to message the Scrum Master, who marks it on the team calendar on the Dashboard: Not available today is one tap."],
  ["Do we still need the capacity spreadsheet?","No. People mark their own leave under My sprint and confirm it at the start of each sprint; Today shows who hasn't. Unplanned days off go in the same day, from the calendar on the Dashboard."],
  ["Another team says they're waiting on us. What do we do?","It shows on your Blockers tab under Other teams waiting on you, and on Today. Accept with the date you can deliver by, or decline with a reason. The other team sees your answer."],
  ["How do I start a fresh sprint?","Click New sprint. It continues the numbering, starts the day after the last sprint and skips weekends and holidays. Then mark known leave and paste the export once planning is done."]];
  h+=`<div class="card"><h2>Questions</h2>${Q.map(([q,a])=>`<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")}</div>`;}
 else{h+=`<div class="card"><h2>Getting started</h2><ol>
  <li><b>Choose where the data lives.</b> The first time Headroom opens, pick Just me on this computer, Start a shared file for my team (in OneDrive or a synced SharePoint library), or Join my team's shared file. Settings → Share with your team changes it later.</li>
  <li><b>Add your teams.</b> Team and leave → Scrum teams → Add team (Payments, Mobile, Platform and so on).</li>
  <li><b>Add people.</b> Use full names as they appear in your Scrum tool. Set % on team for anyone shared with another team.</li>
  <li><b>Check Settings.</b> Focus hours, hours per point, sprint length, working week, holidays, the states that count as done, and your colours.</li>
  <li><b>Create a sprint.</b> New sprint: start date, length in working days and the sprint goal. Weekends and holidays are skipped.</li>
  <li><b>Mark leave.</b> On the team calendar, pick a status, then tap days. Use Not available today when someone is out unexpectedly.</li>
  <li><b>Make it a daily rhythm.</b> Day 1: everyone opens My sprint, marks their leave and clicks "My leave is correct". Every sprint day: paste the export once. Every morning: the Scrum Master clears Dashboard → Today. This replaces the capacity spreadsheet.</li>
  <li><b>Paste your stories.</b> Export the sprint's stories (include Closed, Updated, Created and Opened by), paste them under Stories, check the columns and import. Paste again every day or two.</li>
  <li><b>Set your name.</b> Settings → You, so the change history and approvals show who did what.</li>
  <li><b>Run-the-business teams.</b> On Team and leave, set the unplanned work reserve (for example 20% for a team that also handles support), then log incidents and support time under Dashboard → Unplanned work.</li>
  <li><b>During the sprint.</b> Dashboard → Capacity for the team calendar, load and suggested moves; Product Owner and scope to approve additions; Needs attention for flags; Blockers for impediments and waits on other teams.</li>
  <li><b>At review and retro.</b> Dashboard → Retro: record whether the goal was met, open with the sprint facts and add retro actions.</li>
  <li><b>Before planning.</b> Create the next sprint, mark known leave, then Dashboard → Plan next sprint for capacity and a recommended commit.</li>
  <li><b>For leadership.</b> The Leadership tab shows every team. Download report saves a read-only copy to email.</li></ol>
  <p>To look around first, use Settings → Load sample data (three made-up teams).</p></div>
  <div class="card"><h2>What each tab is for</h2><table>
  <tr><th>Leadership</th><td>All teams' current sprints: health, progress, load, scope changes, goals met and data age. Compare, Dependencies (the Scrum of Scrums board), Epics, Risks, and Download report.</td></tr>
  <tr><th>My sprint</th><td>For each team member: my stories, my load, my leave for this sprint and the next, and what I own.</td></tr>
  <tr><th>Dashboard</th><td>One team's sprint: Today (the morning checklist), Capacity (with the team calendar and the developer and QA split), Product Owner and scope, Needs attention, Burndown and burnup, Unplanned work, Blockers, Retro and Plan next sprint.</td></tr>
  <tr><th>Team and leave</th><td>Teams, people, the team calendar and team events.</td></tr>
  <tr><th>Stories</th><td>Paste or choose an export, match columns, import, and see the sprint's stories.</td></tr>
  <tr><th>Trends</th><td>The last 6 sprints: velocity, predictability, where mid-sprint work comes from, people, spillover and a sprint table.</td></tr>
  <tr><th>Settings</th><td>Your name, sharing, colours, capacity rules and sizing, states, holidays, what leadership sees, change history, backup and About.</td></tr>
  <tr><th>Help</th><td>This guide, the glossary and every calculation.</td></tr></table></div>`;}
 return h+`</div>`;}


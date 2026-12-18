<div align="center">

<img src="docs/logo.svg" width="72" height="72" alt="">

# Headroom

**Sprint capacity and Scrum guardrails for one or many teams, in one offline HTML file.**

Headroom sits on top of Jira, Azure DevOps or ServiceNow. It reads their exports and catches the gaps people leave in the Scrum process. It isn't another tracker.

[![Latest release](https://img.shields.io/github/v/release/sameerkinger/headroom?label=release&color=5b5bd6)](https://github.com/sameerkinger/headroom/releases/latest)
[![Checks](https://github.com/sameerkinger/headroom/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/sameerkinger/headroom/actions/workflows/checks.yml)
[![MIT licence](https://img.shields.io/badge/licence-MIT-2f7d6d)](LICENSE)
![No network calls](https://img.shields.io/badge/network%20calls-none-2f7d6d)

**[Try the demo](https://sameerkinger.github.io/headroom/Headroom.html)** &nbsp;·&nbsp; **[Download](https://github.com/sameerkinger/headroom/releases/latest)** &nbsp;·&nbsp; **[Read the guide](docs/guide.md)**

<img src="docs/dashboard.png" alt="Headroom leadership view with three sample teams" width="900">

</div>

## One sprint with Headroom

Most sprint plans go wrong in small, human ways: leave nobody entered, a story slipped in without a word to the Product Owner, a blocker left to sit. Headroom makes the agreed process the easy path and shows where it slipped. It records what was decided, never who to blame.

| Ceremony | The gap people leave | What Headroom does |
|---|---|---|
| **Refinement** | Unpointed, oversized or stale stories reach planning | Paste the top of the backlog and see which items are ready, why the rest aren't, and whether ready work fills the next sprint |
| **Planning** | The commitment ignores leave, holidays and part-time people | Capacity per person and per day from real availability, and a recommended commit from recent say/do |
| **Daily scrum** | It runs long, and blockers are mentioned but not owned | A 15-minute stand-up timer, one tap per story, and a Today list of what needs the Scrum Master |
| **During the sprint** | Work is added or taken out without the Product Owner knowing | Every addition needs a Product Owner decision and a trade-off; every removal asks why and whether the PO was told |
| **Review** | The stakeholder update is rewritten by hand | A start and an end card to paste into an email, with no story titles or names |
| **Retro** | It runs on memory and opinions | Suggested topics from the sprint's own data, with actions checked against the next sprint |
| **Across teams** | Leaders find problems late | One Leadership view with health, reasons, dependencies and the decisions to take |

## See it

**What needs you today.** Action first, then the checks that came back fine.

<img src="docs/media/today.gif" alt="The Dashboard's Today view and its grouped tabs" width="820">

**Blocked stories, sprint to sprint.** They stay on the list after they leave the sprint, until an export shows them moving.

<img src="docs/media/blocked.gif" alt="The list of stories blocked at the end of earlier sprints" width="820">

**Stakeholder email.** A start and an end card to screenshot or paste into Outlook or Gmail. No story titles, and names are replaced.

<img src="docs/media/email.gif" alt="The sprint start and sprint end email cards" width="820">

## Quick start

1. Open `Headroom.html` in Chrome or Edge. Keep data on this computer, or in a shared file in OneDrive or SharePoint.
2. The setup guide asks for your team, sprint length and sizing.
3. Create the sprint and paste your stories export from ServiceNow, Jira or Azure DevOps.
4. Mark who is off under Team and leave.
5. Each morning, paste the export, run the stand-up and clear Dashboard → Today.

The [guide](docs/guide.md) covers every screen, the formulas, sharing and updating.

## What's inside

- **Capacity from availability:** working, half day or off, per person and per day, with holidays, part-time and team events. Headroom never records why someone is off.
- **Daily stand-up:** a 15-minute timer, one tap per story, blockers raised on the spot.
- **Dashboard:** today's list, capacity against allocation, scope changes and approvals, burndown, blockers, retro, backlog readiness and planning.
- **Sprint guardrails:** Product Owner decisions on added work, reasons for removed work, and blocked stories tracked from sprint to sprint.
- **Product Owner view:** goal health, decisions waiting, progress by epic, stories at risk.
- **My sprint:** each person's stories, load and days off.
- **Leadership:** every team on one page, trends, dependencies, epics, companies and a report to email.
- **Switch on what you need:** testers, unplanned work, several teams, dependencies, companies and epics.

## Why not just use your tool's reports?

Those reports know what happened to the stories. They mostly don't know who was there to do the work, and that's where sprint plans go wrong. Headroom also needs no admin rights, licence or configuration: a browser and an export, so a Scrum Master can start the same day.

<details>
<summary><b>How each tool handles capacity out of the box</b> (from their documentation, December 2026)</summary>
<br>

| | Capacity unit | Individual leave | Updated during the sprint |
|---|---|---|---|
| ServiceNow Agile 2.0 | One group figure in story points per sprint | Adjusted by hand before the sprint starts | No: capacity is fixed once the sprint begins |
| Jira | Velocity from past sprints; a team capacity figure in Plans (premium) | Not in the velocity chart; Plans capacity is adjusted by hand | By hand |
| Azure DevOps | Hours per person per day | Planned days off per person | Yes, by a project or team administrator |
| **Headroom** | Hours per person, converted to points | Days off (planned or on the day), half days, holidays, part-time | Yes, by anyone on the team; each person can also confirm their own leave |

</details>

**What Headroom is not.** It doesn't replace your tool, which stays the system of record for stories. It reads an export rather than connecting live, so someone pastes it once a day; the Today list reminds them. Use its numbers to start a conversation in the team. They aren't built to rank people.

## Privacy and security

- **No network calls.** The page's security policy blocks them, and it only runs its own script. No account, no server, no tracking.
- **Your data stays with you,** in your browser or in a shared file you choose.
- **Leaders see totals, not names,** unless you turn names on.
- **Real team data:** other pages opened from files on the same computer can read browser storage in Chrome and Edge. Host Headroom on an internal web address, or turn on the passphrase lock in Settings → Your data. Use the online demo with sample data only.

More in the [guide](docs/guide.md#security), the [code review](docs/code-review.md) and a one-page [security fact sheet](docs/security.md) for IT teams.

## Download and check

Each release has `Headroom.html` and a `SHA256SUMS.txt` file, and from 2.13.0 a signed build attestation. The release is the only official copy. To check yours, compare its checksum with `SHA256SUMS.txt`:

- Windows (PowerShell): `Get-FileHash .\Headroom.html -Algorithm SHA256`
- macOS or Linux: `shasum -a 256 Headroom.html`

## Feedback and contributing

Settings → About → Send feedback opens a new issue with the version filled in and nothing from your data. Please leave out real names, leave and exports. Issues and pull requests are welcome: [CONTRIBUTING.md](CONTRIBUTING.md) explains the layout, the build and the tests. Report security problems privately through [SECURITY.md](SECURITY.md). Changes in each release are in [CHANGELOG.md](CHANGELOG.md).

## Licence

MIT, see [LICENSE](LICENSE). Use it, change it and build on it, including commercially, and keep the copyright notice with Sameer Kinger's name. Created by [Sameer Kinger](https://github.com/sameerkinger).

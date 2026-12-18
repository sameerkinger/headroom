# Headroom security fact sheet

For IT and security teams reviewing Headroom before people use it at work. Every claim on this page can be checked against the source file in this repository.

## In one paragraph

Headroom is a single HTML file that runs offline in the browser. It has no server, no account and no telemetry. Its Content Security Policy blocks every network connection, and the code contains no calls that send data anywhere. Data stays in the browser on the user's computer, plus an optional JSON file the user picks. Each release is published with a SHA-256 checksum.

## Network

- **The policy blocks network access.** The page's Content Security Policy sets `default-src 'none'` and `connect-src 'none'`, and also blocks fonts, objects, forms and base URLs. With that policy the browser refuses any request from the page's code.
- **The code makes no requests.** There are no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `sendBeacon` calls in Headroom.html. You can confirm this by searching the file.
- **Two links leave the page, and only when clicked:** "Send feedback" (opens a GitHub issue form) and "Get the latest version" (opens the GitHub releases page). Nothing is sent unless the user clicks one and submits something on GitHub themselves.
- **No external code.** There are no third-party libraries, CDNs or web fonts. The one inline script runs only because its SHA-256 hash is in the policy, and the policy doesn't allow `eval`.

## Where data is stored

- **In the browser**, under the origin the file is opened from: IndexedDB (the main store) and localStorage (a copy, while it fits).
- **Optionally, in a JSON file the user chooses**, to share with their team or keep a copy, for example in a OneDrive folder. The browser asks the user for permission to read and write that file. Headroom can't touch any other file.
- **Nowhere else.** There is no cloud copy.

### Pages opened from files share storage

Chrome and Edge give every page opened from a file on the computer (`file://`) the same storage area. Any other HTML file a user opens from disk in the same browser profile can run its own script and read what Headroom keeps in localStorage and IndexedDB. Headroom's own policy can't prevent this, because the other page has its own policy.

The public demo on `sameerkinger.github.io` has the same problem for every page under that address, so it shows a notice asking for sample data only.

Ways to close the gap, best first:

1. **Host Headroom on an internal web address of its own**, for example an intranet site or an internal static host. A page with its own address has storage no other site can read.
2. **Turn on the passphrase lock** (Settings → Your data). See below.
3. **Use a browser profile only for Headroom**, and don't open other HTML files from disk in it.

Settings → "Will Headroom work here?" shows whether the current setup keeps the data apart.

### Passphrase lock

Optional and off by default. With the lock on:

- What Headroom keeps in IndexedDB (the data, the shared-file base copy, the pre-update copy and any set-aside copy) is encrypted with AES-GCM. The 256-bit key comes from the passphrase through PBKDF2-SHA-256 with 600,000 iterations and a random salt. Each write uses a new random IV, and each value is bound to its slot name.
- No readable copy of the data is kept in localStorage.
- The key is created as non-extractable and lives only in the open tab's memory. Each tab asks for the passphrase when it opens. "Lock now" forgets it.
- The salt, the iteration count and an encrypted check word are stored in localStorage and in IndexedDB. The passphrase is never stored.

What it doesn't cover:

- The shared team file, downloaded backups, reports and Excel exports are plain files. Keep them in folders only the right people can open.
- A page that can read storage can still delete it, or try to guess the passphrase offline from the stored salt and check word. Use a long passphrase; a few unrelated words work well.
- The lock keeps data private; it doesn't stop tampering. A page that can write storage could put back an older sealed copy, or plant readable data that Headroom then seals as its own.
- Older versions see no data while the lock is on and can't overwrite the sealed copy. If an older version saves new data anyway, the next unlock keeps the newer data and sets the sealed copy aside under Settings → Your data, where it can be downloaded.
- The name a user picks as "me", the feature switches and the file handles stay readable. File handles name a file; they don't hold its contents.
- If the passphrase is forgotten, the data in that browser can't be recovered. The unlock screen can erase it so the user can restore a backup or reopen the shared file.
- Versions before 2.13.0 can't read locked data. Turn the lock off before going back to an older version, and close other Headroom tabs before turning the lock on.

## What data it holds

- **Team members:** name, role, company, share of time on the team, and other spellings of the name used in exports.
- **Availability per day:** available, half day or not available. The reason for an absence is never recorded.
- **Stories from the user's own export:** ID, title, assignee, points, state and dates.
- **Stand-up updates and notes, blockers, retrospective actions, and a change history** that records who changed what.

It doesn't hold passwords, contact details, health information or analytics.

## Who can see it

- Anyone who can use the browser profile on that computer, or open the shared file.
- Other pages opened from files in the same browser profile, unless the passphrase lock is on (see above).
- Headroom has no logins of its own. Access control comes from the operating system account and from the folder permissions on the shared file.
- The Leadership view and the Excel export hide people's names by default (Settings → Privacy). With names hidden, no row in the Excel file describes fewer than three people.

## Keeping and deleting

- **Settings → Keeping data:** day-by-day availability is reduced to totals after 6, 12 or 24 months.
- **Deleting a person** removes their data everywhere in Headroom, including their name in the change history.
- **Erase everything** clears what Headroom keeps in that browser, including the passphrase lock. A shared file is left untouched, so it can be deleted separately.

## Integrity

- **Checksums:** every release lists the SHA-256 of Headroom.html in `SHA256SUMS.txt`. To check a download:
  - On Windows: `certutil -hashfile Headroom.html SHA256`
  - On Mac or Linux: `shasum -a 256 Headroom.html`
- **Build provenance:** from 2.13.0, each release's Headroom.html gets a signed GitHub attestation. A workflow rebuilds the file from the source at the release tag, checks it matches the download byte for byte, and signs it. To check a download: `gh attestation verify Headroom.html --repo sameerkinger/headroom`.
- **Pinned build tools:** the GitHub Actions the checks use are pinned to exact commits, so a changed upstream tag can't change what runs.
- **Tests:** an automated suite of more than 380 browser tests runs on every change and before each release. It includes checks that injected markup in names and settings is not executed, and that no team member's name can be read from browser storage while the lock is on.
- **Code review:** each medium or large change gets an independent review. The findings are recorded in [code-review.md](code-review.md).

## Limits to know

- **Encryption:** browser storage is encrypted only when the passphrase lock is on. The shared file is never encrypted by Headroom. Rely on the computer's disk encryption as well, and keep the shared file in a folder only the team can open.
- **Shared file:** it is plain JSON, so anyone with access to it can read it.
- **Browsers:** Headroom is built and tested for current Chrome and Edge. File sharing needs one of them. Other browsers aren't tested yet.

## Questions

Open an issue at https://github.com/sameerkinger/headroom/issues.

# Expedition authoring and Supply Station release checklist

**Purpose:** keep an expedition's authored content, package manifest, catalogue entry, host compatibility pins and downloadable ZIP in agreement. This guide covers the release boundary; it does not replace curriculum review or platform UAT.

## The version rule

A package version belongs to the expedition package. It does not have to equal the Atlas Cosmosis host version. Keep the expedition's own version in its `Package.json` and in the Supply Station catalogue. Bump it whenever distributed expedition content or runtime assets change. Do not change a version field merely to make it resemble the host release.

The catalogue ZIP digest proves which archive is being served. The package manifest proves which files are inside that archive. The host's official-package records prove what the host expects. These are three separate checks; passing one does not imply the other two pass.

## Author the expedition

1. Start from the latest verified expedition template and retain its supported folder structure, shared host bridge, navigation, progress identifiers, and Base/Hardmode parity.
2. Keep content IDs stable across revisions. Do not copy another course's IDs, storage keys, exclusive-game IDs, fragment identifiers, or course-specific lab wiring.
3. Record each lesson's objective, authoritative source, worked example, meaningful visual or simulation, terminology, diagnostic, answer rationale and how Hardmode advances beyond Base.
4. Give each diagnostic a distinct application task. Review repeated stems and answer sets; document intentional tutorial repetition.
5. Keep visual assets local and offline-capable. Record creator, exact source, version/date, licence, attribution, transformations and affected lessons. Supply meaningful figure descriptions and text alternatives for essential diagrams.
6. Test game mechanics and learning together: success, failure, retry, pause/resume, touch, keyboard, reduced motion, saved progress and offline launch. A screenshot or syntax check alone is not sign-off.
7. Keep temporary downloads, source archives that cannot be redistributed, test fixtures and author notes outside the distributable folder.

## Build the package

1. Finalise the staged expedition directory first. Include only the supported root files and directories; avoid nested duplicate course roots.
2. Update the package's own version and metadata in `Package.json`. Add every shipped payload file to `files` with its exact byte size and SHA-256. Remove records for files no longer shipped.
3. Verify there is exactly one `Package.json`. Every package payload file must be listed once, with a safe relative path. The manifest itself is not listed as a payload record.
4. Build the ZIP from the staged directory without changing files after manifest generation. Rebuilding or editing one byte changes the archive digest.
5. Run `python3 tools/catalog.py` to regenerate the catalogue from the exact ZIP bytes, then run `python3 tools/catalog.py --check`. The checker validates package ID/version, complete manifest coverage, sizes and file hashes before it accepts the catalogue.

## Update the Atlas host compatibility records

When an official package changes, update the matching host records in `Core/OfficialPackages.js` from that exact approved ZIP and its internal manifest. Do not hand-copy old values or derive pins from a different folder. Preserve any explicit legacy-archive allowlist only when continued acceptance of that exact older ZIP is intentional.

For every package, verify these identities:

| Layer | Must match |
|---|---|
| Package manifest | Course ID, package version, and every shipped file's size and SHA-256 |
| Supply Station catalogue | Same course ID and version; exact downloadable ZIP's byte count and SHA-256 |
| Atlas host pins | Current manifest records, plus only explicitly supported legacy archive identities |

Keep old supported archives clearly versioned. A matching catalogue digest says the old ZIP was published intact; it does not say the content is current against newer host records.

## Release gate

- Run the catalogue check on the exact publishing tree.
- Verify all archive payload entries are covered by the manifest; reject missing, extra, duplicate, unsafe or hash-mismatched paths.
- Re-open both editions from the resulting ZIP in Atlas. Check lessons, figures, notes, exclusive games, progress, offline behavior and update/restore.
- Test fresh install, reinstall/update over a previous package, and import of any explicitly supported legacy archive. Confirm notes/progress behavior is intentional.
- Review the final package ZIP SHA-256 and catalogue entry after the last rebuild. Record the host commit, catalogue commit and package digest together.
- Report actual device/browser/orientation coverage and remaining limitations. Do not call a static manifest check an end-to-end test.

## Current reconciliation note

The five catalogue archives present in the checked 4.5.6 workspace are valid, explicitly allowlisted **4.4.1** packages. Their archive hashes match the catalogue and legacy allowlist. Their internal file records do not fully match the host's current expected records (ANAT101 2 missing/7 changed; ECOL101 1/4; ENVR111 1/6; HYDR311 1/6; PLAN121 1/4). Keep these as labelled legacy packages until rebuilt from authoritative updated expedition sources. Never relabel these existing ZIPs as newer content.

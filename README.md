# Atlas Cosmosis Supply Station

A static catalogue for published expeditions, music and themes. The site runs
on GitHub Pages from the root of main. It has no server, accounts or AI API.


## Expedition authoring

Use [`docs/EXPEDITION_AUTHORING_AND_RELEASE_CHECKLIST.md`](docs/EXPEDITION_AUTHORING_AND_RELEASE_CHECKLIST.md) when building or publishing an expedition. It covers version ownership, complete package manifests, catalogue hashes, host pins and release verification.


## Publish a pack

1. Put the finished, tested pack in the matching folder under packages.
2. Add one record to supplies.json with a unique lowercase id, type, title,
   description, version, license and file. The file is a repository-relative
   path such as packages/expeditions/example.zip. Types are expedition, music
   and theme. Keep unpublished and private material out of this public repo.
3. Run `python3 tools/catalog.py`. Commit the pack, supplies.json and the
   generated catalog.json together. The validation workflow checks the
   catalogue and hashes. Upload only material you have rights to distribute.
4. Enable Pages in Settings → Pages → Deploy from a branch → main → / (root).
   Check the Pages deployment in Actions and open the published site.

The catalogue includes SHA-256 hashes and byte sizes for direct installation
in Atlas Cosmosis. These detect changed downloads against the published
catalogue. They do not independently authenticate the publisher.

## Pack formats

* Expeditions use the Atlas community ZIP format with Package.json and
  per-file hashes. Install through Supply Station.
* Music uses a .atlasradio file or ZIP containing one such file. The current
  starter accepts atlas-radio-1 data with embedded Ogg tracks and credits.
* Themes use JSON with format atlas-theme-1 and a theme object containing
  version 1, id, name, scheme (dark or light), and eight hex colour tokens.
  The updated starter validates contrast before accepting a theme.

The opening catalogue includes Beacon Drift, Low Orbit and Tidal Night. GitHub Pages
has hosting and bandwidth limits. For large libraries, use a separate
distribution plan before publishing large files.


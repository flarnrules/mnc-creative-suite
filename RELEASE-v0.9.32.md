# v0.9.32 — Browser autosave

- Store project snapshots, including embedded art, in IndexedDB instead of the small localStorage quota.
- Read existing localStorage backups on migration and retain the legacy copy.
- Wait for the transaction to complete before reporting a successful save; warn on failed or pending writes.
- JSON export/import remains unchanged in format. Import explicitly reports whether it was saved.
- Do not auto-overwrite unreadable browser storage with a starter project.

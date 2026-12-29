# when2post release and recovery

Target https://when2post.andresmakes.net. Use Tommy Deploy for registration, artifact verification, status, logs and DNS, with the private when2post runbook for the container lifecycle. The generic replacement and rollback commands refuse stateful apps.

## First launch

1. Review the successful Tommy main push for the exact SHA. CI builds a linux/amd64 image with the revision label and checks startup, creation, restart and read. It uploads one Docker archive. A push alone never changes Tommy.
2. Review the operator registry, XML digest, DNS and resources with the owner. Stage the approved image through the private image tool. Use the reviewed Unraid template, bridge networking, HTTP port 8080, user 99:100 and one writable local directory mounted at /data. Keep the SQLite database, WAL and shared memory files together. Start with an empty directory. Never run two writers.
3. Require HTTPS, disabled proxy caching, a read timeout above 20 seconds and forwarding of the Authorization header. Confirm /health, root, public DNS and an external HTTPS check. Verify collaboration and persistence after restart with a test calendar. Never publish its link. Inspect startup logs privately.
4. Register autostart and Websites membership, verify GUI editability and record revision, image ID, template digest and probes privately. A first install has no earlier image. On failure preserve files and logs and review recovery with the owner.

## Updates and recovery

Inspect health and free space, identify the active image and stop writes for cutover. Obtain required approvals for backups, replacement, routing and cleanup. Take a consistent backup in approved private storage using the [SQLite online backup API](https://sqlite.org/backup.html) or stop the process cleanly and copy the complete database directory. Never copy a running main file alone. Validate a separate restored copy with PRAGMA integrity_check and a known calendar read. Retain the outgoing image and template.

Test forward migrations and backward compatibility on a restored copy first. Verify the new version through the same template and probes before retiring anything.

On failure stop the candidate and preserve the failed data directory. Restore the previous image with the same mount for compatible schemas. For incompatible changes restore the verified snapshot into a fresh directory with the original ownership and permissions and run the prior version against that copy. Restoring can lose intervening writes and requires explicit approval. Recheck health, links and persistence. Never prune backups or failed artifacts automatically.

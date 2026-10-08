---
name: Transitive lockfile security
description: Avoid assuming a depth-based dependency update refreshed a firewall-blocked locked package.
---

A successful dependency-resolution step or depth-based pnpm update does not guarantee that a stale transitive lockfile entry changed. Inspect the actual locked resolution when the package firewall keeps rejecting the same release.

**Why:** An imported Express dependency retained a firewall-blocked transitive release even after a depth-based update. Its current parent allowed a newer safe release, which installed successfully with a narrow override.

**How to apply:** Check the latest parent and transitive releases and the parent's supported range. Prefer updating the parent. If it is already current, use a narrowly scoped override to the supported safe release and confirm the lockfile changed. Never bypass the firewall or disable release-age protection.

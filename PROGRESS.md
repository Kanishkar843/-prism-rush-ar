# Release status

Continuation deployed quaternion calibration, adjustable camera capture, local invitation scanning, transport recovery, presence heartbeats, five interactive solo bosses and an offline recovery page. See [production evidence](docs/test-results.md) and [measured synchronization](docs/performance-report.md).

Next priorities are physical AR and install validation, spatial and stationary marker modes, persistent profiles, mobile navigation and completion of the original gameplay and performance criteria. See [acceptance matrix](docs/acceptance-matrix.md).
Baseline 7b88c6d815e376d7b7692a1f29ac87cfc4b87d7d. The initial playable release is online. The public origin, manifest and icon were reachable. The server returned authenticated WebSocket room data after the ws dependency fix. The production simulation admitted ten independent guest sessions into balanced teams and rejected a concurrent eleventh join. Chromium exercised solo scoring using synthetic video. See docs/known-limitations.md before evaluating compliance. Count new commits using git rev-list --count 7b88c6d..HEAD. The 100-commit acceptance threshold remains outstanding.

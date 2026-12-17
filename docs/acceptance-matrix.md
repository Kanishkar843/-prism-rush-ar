# Production acceptance

Baseline audited at cd9910e. The checkout matched origin/main and contained 13 new commits.

| Requirement | Baseline status | Code and acceptance evidence or remaining work |
|---|---|---|
| Original branding and procedural preview | COMPLETE | app/Prism.tsx, public/prism.svg and the release capture |
| Dedicated mobile screens, calibration, workshop, settings, tutorial | PARTIAL | app/page.tsx combines menu and lobby. Needs separate navigation, device layouts and screenshots |
| Camera overlay and touch | COMPLETE | app/page.tsx and synthetic Chromium journey. Physical cameras remain unverified |
| Full motion correction and recovery | PARTIAL | app/useTilt.ts tracks horizontal heading. Test yaw, pitch, roll, calibration, and loss |
| Spatial placement and anchoring | MISSING | Validate immersive AR with hit testing and optional anchors on supported hardware |
| Local marker tracking and QR scanning | MISSING | Invite QR generation exists. Accept a local worker decode and shared objective identity |
| Room capacity, teams, invitations and rematch | COMPLETE | engine.ts, app/api/play/route.ts and smoke.mjs verify concurrent admission and consistent results |
| Ten WebSockets, recovery and idle migration | PARTIAL | socket.mjs verifies one connection. Require simultaneous sockets, forced loss and recovery |
| Cost, latency, frame pacing and memory | UNVERIFIED | Bounded integration and physical-device measurements needed |
| Eight devices and ten abilities | PARTIAL | engine.ts exposes basic effects. Test distinct outcomes and balance |
| Distinct bosses, practice, and progression | PARTIAL | Orbit Break exists. Boss names currently change after a hit threshold |
| Accounts and progression | MISSING | schema.sql currently stores transient rooms. Require authenticated profile, idempotent rewards and deletion |
| Audio, haptics and effects | PARTIAL | app/page.tsx synthesizes a basic tone. Require layered event cues, volume and motion alternatives |
| PWA, offline, wake lock and fullscreen | PARTIAL | Manifest and icon work. Install, private cache isolation and offline behavior need validation |
| CI, production deploy and documentation | PARTIAL | Prior Vercel release and CI exist. Verify every release against a pushed revision |
| Physical Android and iOS checks | BLOCKED | Requires devices and WebXR hardware for feature-specific checks |
| 100 genuine new commits | PARTIAL | 13 at baseline. Count from 7b88c6d and only commit independently useful changes |

## Next engineering tasks

1. Extract quaternion math, test rotations, add recalibration and stale tracking recovery.
2. Extract camera lifecycle, add resolution settings, test stream teardown and permission denial.
3. Decode invite and stationary marker QR locally in a worker. Add loss and reacquisition tests.
4. Build and validate WebXR hit-test placement and anchor capability negotiation.
5. Isolate snapshot transport, fix stale polling state, recover the reserved seat after refresh, then exercise concurrent sockets.
6. Add server presence leases, migration, match expiry and room isolation tests.
7. Separate solo encounters and equipment rules. Test each pattern and progress transition.
8. Split menus, lobby, HUD and results into independently responsive screens.
9. Add versioned profile and award migrations, then implement optional registration and deletion.
10. Add audio controls, PWA lifecycle, install verification and isolated bounded performance reporting.

## Continuation evidence

| Requirement | Status | Evidence |
|---|---|---|
| Orientation calibration and smoothing | PARTIAL | Quaternion math and controls shipped. Hardware tracking and interruption remain unverified |
| Invitation QR scanner and camera fallback | PARTIAL | Worker and privacy flow shipped. Chromium tested permission denial and fallback. Printed-code decoding on a phone remains unverified |
| Five solo encounters | PARTIAL | Distinct two-stage mechanics and rewards, with behavior tests. Individual 3D models, audio identities and practice remain open |
| Ten simultaneous sockets | COMPLETE | Production harness tested capacity, 5v5, room isolation, host loss and reconnect |
| Install and offline | PARTIAL | Worker and offline recovery page shipped. Install and offline gameplay remain unverified or missing |
| Performance | PARTIAL | One fanout measured across ten clients. No query instrumentation or hardware profiling |

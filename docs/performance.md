# Performance
The display loop throttles UI updates to about 31 Hz. The preview caps pixel ratio at two. Each connected socket polls the shared row every 600 ms. This cost grows with concurrent sockets. Measure frame time on hardware and replace high-frequency row reads with event-driven fanout before scaling. No FPS guarantee.

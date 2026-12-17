# Performance report

The player feed queries room state about every 650 ms during active matches and 1.6 seconds in lobbies. A continuously connected client can therefore make roughly 92 active reads or 38 lobby reads per minute before query time. These are cadence calculations. They are separate from measured database activity.

The release test samples time from sending one lobby command until each of ten sockets observes its revision. Run node sockets.mjs ORIGIN to repeat the measurement. One sample across ten subscribers does not establish long-run latency. Independent read and write instrumentation, frame pacing, memory, and bundle benchmarks remain open.

One production run observed 1281, 1295, 1342, 1342, 1363, 1363, 1373, 1382, 1640 and 1640 ms. The median was 1363 ms and nearest-rank P95 was 1640 ms for that fanout. This includes HTTP command processing, snapshot polling and transport. It is not a database query latency measurement.

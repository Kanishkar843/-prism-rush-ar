# Evidence and constraints
[Light Wars](https://lightwarsar.com/) and its [guide](https://lightwarsar.com/how-to-play/) present phone-based squad and solo play. Prism uses its own time-driven virtual emblems. This avoids inferring a person's position from a sensor angle.

[Three.js](https://threejs.org/docs/pages/WebGLRenderer.html) requires WebGL 2. [WebXR](https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API) depends on browser hardware support. [Orientation](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent) can require explicit consent. Treat camera and tracking as optional, with stationary touch play as baseline.

[Vercel](https://vercel.com/docs/functions/websockets) documents upgradeWebSocket for Next.js and bounded function lifetimes. [Redis streams](https://redis.io/docs/latest/develop/data-types/streams/) offer an ordered log. This design uses versioned snapshots for recovery. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) protects account data. Limits and permissions must be tested on each deployment.

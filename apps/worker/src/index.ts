import { Hono } from "hono";
import { validateEnv } from "./config/env.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerTasksRoutes } from "./routes/tasks.js";
import { registerLinksRoutes } from "./routes/links.js";
import { registerGmailRoutes } from "./routes/gmail.js";
import { registerBooksRoutes } from "./routes/books.js";
import { registerReadingRoutes } from "./routes/reading.js";
import type { Env } from "./types/env.js";

const app = new Hono<{ Bindings: Env }>();

// Validate env at startup using a dummy context
const dummyEnv = {} as Env;
validateEnv(dummyEnv);

registerHealthRoutes(app);
registerAuthRoutes(app);
registerTasksRoutes(app);
registerLinksRoutes(app);
registerGmailRoutes(app);
registerBooksRoutes(app);
registerReadingRoutes(app);

app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
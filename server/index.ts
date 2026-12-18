import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { Store } from "./store.js";

const port = Number(process.env.PORT ?? 3001);
const app = createApp(new Store(process.env.DATA_FILE ?? "data/db.json"));

// In production, serve the built React app from the same server.
const clientDist = fileURLToPath(new URL("../client/dist", import.meta.url));
if (process.env.NODE_ENV === "production" && existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => res.sendFile(`${clientDist}/index.html`));
}

app.listen(port, () => console.log(`split-it API on http://localhost:${port}`));

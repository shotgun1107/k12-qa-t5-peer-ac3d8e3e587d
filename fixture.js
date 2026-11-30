"use strict";

const { join } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const initial = require("./k12/migrations/S0-S1.json");

function prepare(directory) {
  const db = new DatabaseSync(join(directory, "db.sqlite"));
  try {
    db.exec("PRAGMA busy_timeout = 1000; PRAGMA journal_mode = DELETE;");
    db.exec("BEGIN IMMEDIATE");
    try {
      const table = db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'peer_items'");

      if (!table.get()) db.exec(initial.sql);
      for (const sql of initial.checks) {
        const result = db.prepare(sql).get();
        if (!result || !Object.values(result)[0]) throw new Error("Peer T5 data check failed");
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.close();
  }
}

module.exports = { prepare };

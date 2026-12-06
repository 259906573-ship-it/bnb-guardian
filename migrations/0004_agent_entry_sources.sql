CREATE TABLE IF NOT EXISTS agent_entry_sources (
  day TEXT NOT NULL,
  source TEXT NOT NULL,
  visits INTEGER NOT NULL CHECK (visits > 0),
  PRIMARY KEY (day, source)
);

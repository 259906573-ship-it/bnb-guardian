CREATE TABLE IF NOT EXISTS agent_api_requests (
  day TEXT NOT NULL,
  transport TEXT NOT NULL CHECK (transport IN ('http','mcp')),
  tool TEXT NOT NULL,
  requests INTEGER NOT NULL CHECK (requests > 0),
  PRIMARY KEY (day, transport, tool)
);

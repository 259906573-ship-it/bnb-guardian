"""Read-only Agent Guardian demo. Requires Python 3.9+ and no wallet credentials."""

import json
import sys
from datetime import datetime, timezone
from time import sleep
from urllib.request import HTTPRedirectHandler, Request, build_opener

BASE = "https://agent-guardian-rc.pages.dev"
REGISTRY = "0xdce03257eb55071257a64a5ba255563de8d566f9"
WALLET = "0x2b63c6c14a0D23B190401aDEBBbA10a8d1459BC2"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def request(path, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = Request(BASE + path, data=data, headers={"Content-Type": "application/json",
                                                  "User-Agent": "AgentGuardianExample/1.0"})
    for attempt in range(3):
        try:
            with build_opener(NoRedirect()).open(req, timeout=15) as response:
                return json.load(response)
        except OSError:
            if attempt == 2:
                raise
            sleep(1)


def require(condition, reason):
    if not condition:
        raise RuntimeError(reason)


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "mcp"
    require(mode in {"mcp", "http"}, "Use mcp or http")
    policy = request("/v1/agent/policy?address=" + WALLET)
    require(policy["chainId"] == 56 and policy["status"] == "ACTIVE", "No active BSC policy")
    require(policy["sourceContract"].lower() == REGISTRY, "Registry mismatch")
    record = policy["record"]
    require(record["hashVerified"] and record["settings"]["perTransactionLimitWei"] == "0",
            "Expected live policy with zero native limit")
    proposal = {
        "walletAddress": WALLET, "chainId": 56,
        "to": "0xc8b0824e7406e45d69230cadf8a2bb8a2005b973", "data": "0x", "valueWei": "1",
        "policyVersion": record["version"], "policyHash": record["policyHash"],
    }
    for _ in range(3):
        if mode == "mcp":
            response = request("/mcp", {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                                        "params": {"name": "agent_transaction_precheck", "arguments": proposal}})
            result = response.get("result", {}).get("structuredContent", {})
        else:
            result = request("/v1/agent/precheck", proposal)
        if result.get("decision") == "DENY":
            break
    require(result.get("decision") == "DENY", "No decision evidenced by the live policy")
    require(result["chainId"] == result["requestedChainId"] == 56, "Chain mismatch")
    require(result["registryAddress"].lower() == REGISTRY, "Registry mismatch")
    require(result["policyHash"] == proposal["policyHash"] and result["policyVersion"] == proposal["policyVersion"],
            "Policy mismatch")
    expires = datetime.fromisoformat(result["expiresAt"].replace("Z", "+00:00"))
    require(expires > datetime.now(timezone.utc), "Precheck expired")
    require(result["broadcast"] is False and result["decision"] == "DENY", "Expected unsigned denial")
    require("SINGLE_NATIVE_LIMIT" in result["reasons"], "Expected a native limit denial")
    require(any(row["code"] == "ACTIVE_POLICY" and row["status"] == "PASS" for row in result["checks"]),
            "Active Policy check missing")
    print(json.dumps({"transport": mode, "agentAction": "STOP", "proposal": proposal, "result": result}, indent=2))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(json.dumps({"agentAction": "STOP", "error": str(error)}), file=sys.stderr)
        sys.exit(1)

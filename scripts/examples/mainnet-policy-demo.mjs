import assert from 'node:assert/strict';

const base = 'https://agent-guardian-rc.pages.dev';
const registry = '0xdce03257eb55071257a64a5ba255563de8d566f9';
const mode = process.argv[2] ?? 'mcp';
assert.ok(['mcp', 'http'].includes(mode), 'Use mcp or http');

async function request(path, body) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(base + path, {
        ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
        redirect: 'error',
        signal: AbortSignal.timeout(14000),
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return await response.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

try {
  const wallet = '0x2b63c6c14a0D23B190401aDEBBbA10a8d1459BC2';
  const policy = await request('/v1/agent/policy?address=' + wallet);
  assert.equal(policy.chainId, 56);
  assert.equal(policy.sourceContract?.toLowerCase(), registry);
  assert.equal(policy.status, 'ACTIVE');
  assert.equal(policy.record?.hashVerified, true);
  assert.equal(policy.record.settings.perTransactionLimitWei, '0');

  const proposal = {
    walletAddress: wallet, chainId: 56,
    to: '0xc8b0824e7406e45d69230cadf8a2bb8a2005b973', data: '0x', valueWei: '1',
    policyVersion: policy.record.version, policyHash: policy.record.policyHash,
  };
  let result;
  for (let attempt = 0; attempt < 3; attempt++) {
    result = mode === 'mcp'
      ? (await request('/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'agent_transaction_precheck', arguments: proposal } })).result?.structuredContent
      : await request('/v1/agent/precheck', proposal);
    if (result?.decision === 'DENY') break;
  }
  assert.equal(result?.decision, 'DENY', 'No decision evidenced by the live policy');

  assert.equal(result?.chainId, 56);
  assert.equal(result.requestedChainId, 56);
  assert.equal(result.registryAddress?.toLowerCase(), registry);
  assert.equal(result.policyHash, proposal.policyHash);
  assert.equal(result.policyVersion, proposal.policyVersion);
  assert.equal(result.broadcast, false);
  assert.ok(Date.parse(result.expiresAt) > Date.now());
  assert.equal(result.checks.find(check => check.code === 'ACTIVE_POLICY')?.status, 'PASS');
  assert.ok(result.reasons.includes('SINGLE_NATIVE_LIMIT'));
  console.log(JSON.stringify({ transport: mode, agentAction: 'STOP', proposal, result }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ transport: mode, agentAction: 'STOP', error: error.message }));
  process.exitCode = 1;
}

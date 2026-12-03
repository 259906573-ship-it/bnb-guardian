import test from 'node:test';
import assert from 'node:assert/strict';
import { AbiCoder } from 'ethers';
import { verifyAgent, AGENT_ID_CONTRACT } from '../src/agent-verify.js';
import { canonicalScanReport, scanReportHash } from '../src/agent-report.js';
import { createWorker } from '../src/worker.js';
import { localStore } from '../src/local-store.js';

const address = '0x9F81A9588c310b90A0636E8D2fb31523a57fbaDC';
const now = () => 1796317015000;
const block = { number: '0x8b93871', timestamp: '0x' + (now() / 1000).toString(16), hash: '0x' + '12'.repeat(32) };

function rpcFixture(overrides = {}) {
  const calls = [];
  const results = {
    eth_chainId: '0x38',
    eth_getBlockByNumber: block,
    eth_getCode: '0x6001',
    eth_call: AbiCoder.defaultAbiCoder().encode(['uint256'], [1n]),
    handleOf: AbiCoder.defaultAbiCoder().encode(['string'], ['sample']),
    ...overrides
  };
  return {
    calls,
    async fetcher(_url, options) {
      const request = JSON.parse(options.body);
      calls.push(request);
      const isHandleLookup = request.method === 'eth_call' && !request.params[0].data.startsWith('0x70a08231');
      const result = results[isHandleLookup ? 'handleOf' : request.method];
      return Response.json(result instanceof Error
        ? { id: request.id, error: { message: 'unavailable' } }
        : { id: request.id, result });
    }
  };
}

test('mainnet identity uses the official balance ABI at the returned block', async () => {
  const { fetcher, calls } = rpcFixture();
  const result = await verifyAgent(address, { fetcher, now });
  assert.equal(result.verificationStatus, 'verified_holder');
  assert.equal(result.hasAgentId, true);
  assert.equal(result.agentIdBalance, '1');
  assert.equal(result.agentName, 'sample.ai');
  assert.equal(result.agentNameStatus, 'resolved');
  assert.equal(result.blockNumber, Number(BigInt(block.number)));
  assert.equal(result.checkedAt, new Date(now()).toISOString());
  assert.equal(calls.length, 5);
  assert.deepEqual(calls[2].params, [AGENT_ID_CONTRACT, block.number]);
  assert.equal(calls[3].params[0].to, AGENT_ID_CONTRACT);
  assert.match(calls[3].params[0].data, /^0x70a08231/);
  assert.equal(calls[3].params[1], block.number);
  assert.equal(calls[4].params[1], block.number);
});

test('zero NFT balance is distinct from RPC errors, wrong chain and stale blocks', async () => {
  for (const [overrides, status, error, balance] of [
    [{ eth_call: '0x' + '00'.repeat(32) }, 'no_agent_id', null, '0'],
    [{ eth_call: Error('network') }, 'unavailable', 'RPC_UNAVAILABLE', null],
    [{ eth_call: '0x01' }, 'unavailable', 'RPC_UNAVAILABLE', null],
    [{ eth_chainId: '0x61' }, 'unavailable', 'RPC_CHAIN_MISMATCH', null],
    [{ eth_getBlockByNumber: { ...block, timestamp: '0x1' } }, 'unavailable', 'RPC_BLOCK_UNAVAILABLE', null],
    [{ eth_getCode: '0x' }, 'unavailable', 'AGENT_ID_CONTRACT_UNAVAILABLE', null]
  ]) {
    const { fetcher } = rpcFixture(overrides);
    const result = await verifyAgent(address, { fetcher, now });
    assert.equal(result.verificationStatus, status);
    assert.equal(result.error, error);
    assert.equal(result.agentIdBalance, balance);
    assert.equal(result.hasAgentId, balance === '0' ? false : null);
  }
});

test('reverse resolution failure preserves verified holdings', async () => {
  const { fetcher } = rpcFixture({ handleOf: Error('temporarily unavailable') });
  const result = await verifyAgent(address, { fetcher, now });
  assert.equal(result.hasAgentId, true);
  assert.equal(result.agentName, null);
  assert.equal(result.agentNameStatus, 'unavailable');
});

test('malformed, mixed-case checksum errors and zero addresses use no RPC', async () => {
  const { fetcher, calls } = rpcFixture();
  for (const address of ['name.ai', '0x0', '0x' + '00'.repeat(20), '0x9f81A9588c310b90A0636E8D2fb31523a57fbaDC']) {
    assert.equal((await verifyAgent(address, { fetcher, now })).verificationStatus, 'invalid_address');
  }
  assert.equal(calls.length, 0);
});

test('Worker Verify maps RPC failures to 503 and enforces a shared lookup budget', async t => {
  const db = localStore(':memory:');
  t.after(() => db.close());
  const { fetcher, calls } = rpcFixture({ eth_call: Error('offline') });
  const worker = createWorker({ now, lookupAgent: (input, settings) => verifyAgent(input, { ...settings, fetcher }) });
  const base = 'https://guardian.example';
  const env = { MONITOR_DB: db, PUBLIC_BASE_URL: base, RATE_LIMITER: { limit: async () => ({ success: true }) } };
  const call = suffix => worker.fetch(new Request(base + '/v1/agent/verify' + suffix), env);
  assert.equal((await call('?address=bad')).status, 400);
  assert.equal((await call('?address=' + address + '&address=' + address)).status, 400);
  assert.equal(calls.length, 0);
  assert.equal((await call('?address=' + address)).status, 503);
  db.prepare('UPDATE request_limits SET hits=? WHERE ip_hash=?').bind(90, 'agent-verify-global').run();
  assert.equal((await call('?address=' + address)).status, 429);
  assert.equal(calls.length, 4);
});

const report = {
  walletAddress: address, chainId: 56, blockNumber: 137224924, scanTimestamp: '2026-12-03T17:00:00.000Z',
  ruleVersion: 1, coverage: { status: 'insufficient', tested: 1 }, findings: [],
  riskLevel: 'unknown', securityScore: null, unknownData: ['missing allowance index']
};

test('scan hash is deterministic across key order and excludes interpretation fields', () => {
  const reordered = Object.fromEntries(Object.entries(report).reverse());
  reordered.walletAddress = address.toLowerCase();
  reordered.coverage = { tested: 1, status: 'insufficient' };
  reordered.aiExplanation = 'Important context';
  reordered.reportHash = 'external value';
  assert.equal(scanReportHash(reordered), scanReportHash(report));
  assert.notEqual(scanReportHash({ ...report, ruleVersion: 2 }), scanReportHash(report));
  assert.throws(() => canonicalScanReport({ ...report, riskLevel: 'low', securityScore: 100 }), /INVALID_SCAN_REPORT/);
  assert.throws(() => canonicalScanReport({ ...report, findings: [{ amount: 1.2 }] }), /INVALID_REPORT_VALUE/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { MaxUint256 } from 'ethers';
import { localSecurityFixture } from '../../scripts/security/local-demo.js';
import { verifyReportHash } from '../../src/security/report.js';

test('local chain scan, self-reported passport, policy hash, Allow/Deny/Unknown and MCP follow one workflow',async t=>{
  const fixture=await localSecurityFixture();
  t.after(fixture.close);
  const result=await fixture.run();
  assert.equal(result.chainId,31337);
  assert.equal(result.report.agentIdentity.hasAgentId,true);
  assert.ok(verifyReportHash(result.report));
  assert.equal(result.passport.record.reportType,'SELF_REPORTED');
  assert.equal(result.passport.expectedReportHashMatches,true);
  assert.equal(result.policy.record.hashVerified,true);
  assert.equal(result.allow.simulated,true);
  assert.equal(result.allow.requiresHumanApproval,true);
  assert.ok(result.deny.reasons.includes('UNLIMITED_APPROVAL'));
  assert.ok(result.unknown.reasons.includes('DAILY_NATIVE_HISTORY_UNAVAILABLE'));
  assert.equal(await fixture.token.allowance(fixture.user.address,fixture.id.target),50n);
});

test('policy version and hash guards reject stale input, and over-limit transactions are denied',async t=>{
  const fixture=await localSecurityFixture();
  t.after(fixture.close);
  await fixture.connectPolicy();
  const prior=(await fixture.call('/v1/agent/policy?address='+fixture.user.address)).data.record;
  await fixture.connectPolicy();
  const stale=await fixture.call('/v1/agent/precheck',{...fixture.approval(2n),policyVersion:prior.version});
  const wrong=await fixture.call('/v1/agent/precheck',{...fixture.approval(2n),policyHash:prior.policyHash});
  const tooMuch=await fixture.call('/v1/agent/precheck',{...fixture.native,valueWei:'1001'});
  assert.equal(stale.data.decision,'DENY');
  assert.equal(wrong.data.decision,'DENY');
  assert.ok(tooMuch.data.reasons.includes('SINGLE_NATIVE_LIMIT'));
  assert.ok(tooMuch.data.reasons.includes('DAILY_NATIVE_LIMIT'));
});

test('local allowance revocation is reflected by fresh read and never inferred from approval history',async t=>{
  const fixture=await localSecurityFixture();
  t.after(fixture.close);
  const read=async()=> (await fixture.call('/v1/agent/scan?address='+fixture.user.address)).data.approvals[0];
  assert.equal((await read()).allowanceRaw,'50');
  await (await fixture.token.connect(fixture.user).approve(fixture.id.target,0)).wait();
  assert.equal((await read()).relationship,'NO_ACTIVE_ALLOWANCE');
  await fixture.connectPolicy();
  const hypothetical=await fixture.call('/v1/agent/precheck',fixture.approval(MaxUint256));
  assert.equal(hypothetical.data.broadcast,false);
  assert.equal(await fixture.token.allowance(fixture.user.address,fixture.id.target),0n);
});

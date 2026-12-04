import assert from 'node:assert/strict';
import test from 'node:test';
import { MaxUint256 } from 'ethers';
import { artifacts } from 'hardhat';
import { runtimeMatches } from '../../scripts/deploy/frozen-registry.js';
import { localSecurityFixture } from '../../scripts/security/local-demo.js';
import { verifyReportHash } from '../../src/security/report.js';

test('deployed Registry runtime matches its template and rejects code outside the expected immutable slots',async t=>{
 const fixture=await localSecurityFixture();
 t.after(fixture.close);
 const artifact=await artifacts.readArtifact('AgentGuardianRegistry');
 const code=await fixture.registry.runner.provider.getCode(fixture.registry.target);
 assert.equal(runtimeMatches(code,artifact.deployedBytecode,artifact.immutableReferences),true);
 const changed=code.slice(0,-2)+(code.endsWith('00')?'01':'00');
 assert.equal(runtimeMatches(changed,artifact.deployedBytecode,artifact.immutableReferences),false);
 assert.equal(runtimeMatches('0x',artifact.deployedBytecode,artifact.immutableReferences),false);
});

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

test('seeded local policy transitions preserve monotonic versions and never change the other wallet',async t=>{
 const fixture=await localSecurityFixture();
 t.after(fixture.close);
 const subject=fixture.registry.connect(fixture.user);
 let seed=3467327;
 for(let version=1;version<=32;version++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const single=BigInt(seed%10000);
  const settings=[single+1000n,single,0,Boolean(seed&1),Boolean(seed&2),Boolean(seed&4),[]];
  const transaction=version===1?await subject.registerPolicy(settings):await subject.updatePolicy(settings);
  await transaction.wait();
  const policy=await fixture.registry.getPolicy(fixture.user.address);
  assert.equal(policy.version,BigInt(version));
  assert.equal(policy.settings.perTransactionLimitWei,single);
  assert.equal(policy.disabled,false);
  assert.equal((await fixture.registry.getPolicy(fixture.other.address)).version,0n);
  if(seed&8){
    await (await subject.disablePolicy()).wait();
    assert.equal(await fixture.registry.isPolicyActive(fixture.user.address),false);
    assert.equal((await fixture.registry.getPolicy(fixture.user.address)).version,BigInt(version));
  }
 }
});

test('local HTTP reflects Passport create, update and revoke, and Policy create, update and disable',async t=>{
 const fixture=await localSecurityFixture();
 t.after(fixture.close);
 const seed=await fixture.run();
 const subject=fixture.registry.connect(fixture.user);
 const prior=await subject.getPassport(fixture.user.address);
 const reportHash='0x'+'42'.repeat(32);
 const path='/v1/agent/passport?address='+fixture.user.address+'&reportHash='+reportHash;
 await (await subject.updatePassport([reportHash,prior.report.ruleVersion,prior.report.scanBlock,prior.report.validUntil],
   ['0x'+'0'.repeat(40),0,0,0,'0x'])).wait();
 let row=(await fixture.call(path)).data;
 assert.equal(row.expectedReportHashMatches,true);
 assert.equal(row.record.valid,true);
 await (await subject.revokePassport()).wait();
 row=(await fixture.call(path)).data;
 assert.equal(row.record.revoked,true);
 assert.equal(row.status,'INACTIVE');
 await fixture.connectPolicy();
 const policyPath='/v1/agent/policy?address='+fixture.user.address;
 let policy=(await fixture.call(policyPath)).data;
 assert.equal(policy.record.version,seed.policy.record.version+1);
 assert.equal(policy.record.hashVerified,true);
 await (await subject.disablePolicy()).wait();
 policy=(await fixture.call(policyPath)).data;
 assert.equal(policy.status,'INACTIVE');
 assert.equal(policy.record.disabled,true);
});

test('HTTP and MCP agree on the exact unsigned proposal, policy and block',async t=>{
 const fixture=await localSecurityFixture();
 t.after(fixture.close);
 await fixture.connectPolicy();
 const proposal=fixture.approval(MaxUint256);
 const http=(await fixture.call('/v1/agent/precheck',proposal)).data;
 const mcp=(await fixture.call('/mcp',{jsonrpc:'2.0',id:1,method:'tools/call',params:{
  name:'agent_transaction_precheck',arguments:proposal
 }})).data.result.structuredContent;
 for(const key of ['proposalHash','policyHash','policyVersion','blockHash','decision','requiresHumanApproval']){
   assert.equal(mcp[key],http[key],key);
 }
 assert.equal(http.decision,'DENY');
});

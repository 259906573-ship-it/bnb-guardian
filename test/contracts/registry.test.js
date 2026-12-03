import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { AbiCoder, BrowserProvider, ContractFactory, ZeroAddress, ZeroHash, id, keccak256 } from 'ethers';
import { artifacts, network } from 'hardhat';

const noProof = [ZeroAddress, 0, 0, 0, '0x'];
const types = {
  PassportAttestation: [
    { name: 'agent', type: 'address' }, { name: 'issuer', type: 'address' },
    { name: 'reportHash', type: 'bytes32' }, { name: 'ruleVersion', type: 'uint32' },
    { name: 'scanBlock', type: 'uint64' }, { name: 'validUntil', type: 'uint64' },
    { name: 'nonce', type: 'uint256' }, { name: 'deadline', type: 'uint64' },
    { name: 'issuerEpoch', type: 'uint64' }
  ]
};
let connection, provider, identity, registry, owner, agent, another, signer, snapshot;

async function deploy(name, runner, ...args) {
  const { abi, bytecode } = await artifacts.readArtifact(name);
  const contract = await new ContractFactory(abi, bytecode, runner).deploy(...args);
  await contract.waitForDeployment();
  return contract;
}

const send = async tx => (await tx).wait();
const asAgent = () => registry.connect(agent);

async function hasEvent(transaction, name, address) {
  const receipt = await send(transaction);
  const log = receipt.logs.find(log => log.fragment?.name === name);
  assert.ok(log, name);
  if (address) assert.equal(log.args.agent ?? log.args.issuer, address);
}

async function denied(promise, name) {
  await assert.rejects(promise, error => {
    if (error.revert?.name === name) return true;
    for (const result of [error.data, error.info?.error?.data, error.info?.error?.data?.data]) {
      if (typeof result === 'string' && registry.interface.parseError(result)?.name === name) return true;
    }
    assert.fail('Expected ' + name + ', got ' + error.message);
  });
}

async function report(fields = {}) {
  const block = await provider.getBlock('latest');
  return { reportHash: id('sample scan'), ruleVersion: 1, scanBlock: block.number, validUntil: block.timestamp + 600, ...fields };
}

async function proof(data, { wallet = signer, chainId = 31337, to = registry.target, agentAddress = agent.address,
  nonce = null, deadline = null, epoch = null } = {}) {
  const latest = await provider.getBlock('latest');
  nonce ??= await registry.attestationNonces(agent.address);
  deadline ??= latest.timestamp + 120;
  epoch ??= (await registry.issuers(wallet.address)).epoch;
  const signature = await wallet.signTypedData(
    { name: 'Agent Guardian Registry', version: '1', chainId, verifyingContract: to },
    types, { agent: agentAddress, issuer: wallet.address, ...data, nonce, deadline, issuerEpoch: epoch }
  );
  return [wallet.address, nonce, deadline, epoch, signature];
}

const policy = fields => ({
  dailyLimitWei: 1000, perTransactionLimitWei: 200, effectiveAt: 0,
  requiresHumanConfirmation: true, blockUnknownContracts: true, blockUnlimitedApprovals: true,
  allowedTargets: [], ...fields
});

before(async () => {
  connection = await network.connect('mock');
  provider = new BrowserProvider(connection.provider, undefined, { cacheTimeout: -1 });
  [owner, agent, another, signer] = await Promise.all([0, 1, 2, 3].map(i => provider.getSigner(i)));
  identity = await deploy('MockAgentId', owner);
  registry = await deploy('AgentGuardianRegistry', owner, identity.target, owner.address);
  await send(identity.setHolder(agent.address, true));
  await send(registry.setIssuer(signer.address, true));
  snapshot = await provider.send('evm_snapshot', []);
});

beforeEach(async () => {
  assert.equal(await provider.send('evm_revert', [snapshot]), true);
  snapshot = await provider.send('evm_snapshot', []);
});

after(async () => {
  provider?.destroy();
  await connection?.close();
});

test('holder registers a self-reported address-bound passport with an event', async () => {
  const input = await report();
  await hasEvent(asAgent().registerPassport(input, noProof), 'PassportRegistered', agent.address);
  const passport = await registry.getPassport(agent.address);
  assert.equal(passport.reportType, 0n);
  assert.equal(passport.issuer, agent.address);
  assert.equal(passport.report.reportHash, input.reportHash);
  assert.equal(await registry.isPassportValid(agent.address), true);
});

test('passport and policy creation reject an address without Agent ID', async () => {
  await denied(registry.connect(another).registerPassport.staticCall(await report(), noProof), 'AgentIdRequired');
  await denied(registry.connect(another).registerPolicy.staticCall(policy()), 'AgentIdRequired');
});

test('identity lookup outage rejects writes with a distinct reason', async () => {
  await send(identity.setUnavailable(true));
  await denied(asAgent().registerPassport.staticCall(await report(), noProof), 'AgentIdUnavailable');
  await denied(asAgent().registerPolicy.staticCall(policy()), 'AgentIdUnavailable');
});

test('holder updates its passport, preserves creation time, and cannot register twice', async () => {
  await send(asAgent().registerPassport(await report(), noProof));
  const first = await registry.getPassport(agent.address);
  const changed = await report({ reportHash: id('new scan') });
  await hasEvent(asAgent().updatePassport(changed, noProof), 'PassportUpdated', agent.address);
  const current = await registry.getPassport(agent.address);
  assert.equal(current.createdAt, first.createdAt);
  assert.equal(current.report.reportHash, changed.reportHash);
  await denied(asAgent().registerPassport.staticCall(changed, noProof), 'AlreadyRegistered');
});

test('another holder can manage only its own passport and policy', async () => {
  await send(identity.setHolder(another.address, true));
  const original = await report();
  await send(asAgent().registerPassport(original, noProof));
  await send(asAgent().registerPolicy(policy()));
  await denied(registry.connect(another).updatePassport.staticCall(original, noProof), 'RecordMissing');
  await denied(registry.connect(another).updatePolicy.staticCall(policy()), 'RecordMissing');
  await denied(registry.connect(another).revokePassport.staticCall(), 'RecordMissing');
  await denied(registry.connect(another).disablePolicy.staticCall(), 'RecordMissing');
  assert.equal((await registry.getPassport(agent.address)).report.reportHash, original.reportHash);
  assert.equal((await registry.getPolicy(agent.address)).disabled, false);
});

test('invalid report hash, version, block and expiry are rejected', async () => {
  for (const fields of [{ reportHash: ZeroHash }, { ruleVersion: 0 }, { scanBlock: 0 }, { scanBlock: 999_999 }, { validUntil: 1 }]) {
    await denied(asAgent().registerPassport.staticCall(await report(fields), noProof), 'InvalidPassportReport');
  }
});

test('passport validity ends at expiry', async () => {
  const input = await report();
  await send(asAgent().registerPassport(input, noProof));
  await provider.send('evm_setNextBlockTimestamp', [input.validUntil]);
  await provider.send('evm_mine', []);
  assert.equal(await registry.isPassportValid(agent.address), false);
});

test('holder can revoke or disable its records after losing Agent ID', async () => {
  await send(asAgent().registerPassport(await report(), noProof));
  await send(asAgent().registerPolicy(policy()));
  await send(identity.setHolder(agent.address, false));
  assert.equal(await registry.isPassportValid(agent.address), false);
  assert.equal(await registry.isPolicyActive(agent.address), false);
  await hasEvent(asAgent().revokePassport(), 'PassportRevoked', agent.address);
  await hasEvent(asAgent().disablePolicy(), 'PolicyDisabled', agent.address);
  await send(identity.setHolder(agent.address, true));
  assert.equal(await registry.isPassportValid(agent.address), false);
  assert.equal(await registry.isPolicyActive(agent.address), false);
});

test('authorized attestation binds the issuer, report and subject', async () => {
  const input = await report();
  await hasEvent(asAgent().registerPassport(input, await proof(input)), 'PassportRegistered', agent.address);
  const record = await registry.getPassport(agent.address);
  assert.equal(record.reportType, 1n);
  assert.equal(record.issuer, signer.address);
  assert.equal(await registry.isPassportValid(agent.address), true);
});

test('unapproved issuers and self attestations cannot create attested reports', async () => {
  const input = await report();
  await denied(asAgent().registerPassport.staticCall(input, await proof(input, { wallet: owner })), 'UnauthorizedIssuer');
  await send(registry.setIssuer(agent.address, true));
  await denied(asAgent().registerPassport.staticCall(input, await proof(input, { wallet: agent })), 'UnauthorizedIssuer');
});

test('revoking an issuer invalidates its earlier epoch even after reauthorization', async () => {
  const input = await report();
  await send(asAgent().registerPassport(input, await proof(input)));
  await hasEvent(registry.setIssuer(signer.address, false), 'IssuerUpdated', signer.address);
  assert.equal(await registry.isPassportValid(agent.address), false);
  await send(registry.setIssuer(signer.address, true));
  assert.equal(await registry.isPassportValid(agent.address), false);
});

test('each successful write consumes the current attestation nonce', async () => {
  const input = await report();
  const signed = await proof(input);
  await send(asAgent().registerPassport(input, signed));
  await denied(asAgent().updatePassport.staticCall(input, signed), 'InvalidNonce');
  await hasEvent(asAgent().updatePassport(input, await proof(input)), 'PassportUpdated', agent.address);
  assert.equal(await registry.attestationNonces(agent.address), 2n);
});

test('attestation validation binds chain, contract, address and the signed report', async () => {
  const input = await report();
  for (const details of [{ chainId: 56 }, { to: identity.target }, { agentAddress: another.address }]) {
    await denied(asAgent().registerPassport.staticCall(input, await proof(input, details)), 'InvalidAttestation');
  }
  await denied(asAgent().registerPassport.staticCall({ ...input, reportHash: id('different') }, await proof(input)), 'InvalidAttestation');
});

test('attestation deadlines are enforced separately from report expiry', async () => {
  const input = await report();
  await denied(asAgent().registerPassport.staticCall(input, await proof(input, { deadline: 1 })), 'AttestationExpired');
});

test('policy stores the canonical fields, targets, event and recomputable hash', async () => {
  const settings = policy({ allowedTargets: [identity.target, registry.target].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())) });
  await hasEvent(asAgent().registerPolicy(settings), 'PolicyRegistered', agent.address);
  const current = await registry.getPolicy(agent.address);
  const abi = AbiCoder.defaultAbiCoder();
  const targetsHash = keccak256(abi.encode(['address[]'], [settings.allowedTargets]));
  const expected = keccak256(abi.encode(
    ['bytes32','uint256','address','address','uint32','uint128','uint128','uint64','bool','bool','bool','bytes32'],
    [await registry.POLICY_TYPEHASH(),31337,registry.target,agent.address,1,1000,200,0,true,true,true,targetsHash]
  ));
  assert.equal(current.policyHash, expected);
  assert.deepEqual([...current.settings.allowedTargets], settings.allowedTargets);
});

test('policy reject invalid limits, zero targets, duplicates and oversized lists', async () => {
  const oversized = Array.from({ length: 25 }, (_, index) => '0x' + (index + 1).toString(16).padStart(40, '0'));
  for (const settings of [
    policy({ perTransactionLimitWei: 1001 }), policy({ allowedTargets: [ZeroAddress] }),
    policy({ allowedTargets: [identity.target, identity.target] }), policy({ allowedTargets: oversized })
  ]) await denied(asAgent().registerPolicy.staticCall(settings), 'InvalidPolicy');
});

test('policy update advances version, scheduled policy stays inactive before effectiveAt, and disable emits', async () => {
  await send(asAgent().registerPolicy(policy()));
  const first = await registry.getPolicy(agent.address);
  const { timestamp } = await provider.getBlock('latest');
  const effectiveAt = timestamp + 90;
  await hasEvent(asAgent().updatePolicy(policy({ effectiveAt })), 'PolicyUpdated', agent.address);
  const updated = await registry.getPolicy(agent.address);
  assert.equal(updated.version, 2n);
  assert.notEqual(updated.policyHash, first.policyHash);
  assert.equal(await registry.isPolicyActive(agent.address), false);
  await provider.send('evm_setNextBlockTimestamp', [effectiveAt]);
  await provider.send('evm_mine', []);
  assert.equal(await registry.isPolicyActive(agent.address), true);
  await hasEvent(asAgent().disablePolicy(), 'PolicyDisabled', agent.address);
  assert.equal(await registry.isPolicyActive(agent.address), false);
  assert.equal((await registry.getPolicy(agent.address)).version, 2n);
});

test('issuer administration uses two-step owner transfer and cannot edit another address record', async () => {
  await send(asAgent().registerPassport(await report(), noProof));
  await send(asAgent().registerPolicy(policy()));
  await denied(registry.connect(another).setIssuer.staticCall(another.address, true), 'OwnableUnauthorizedAccount');
  await denied(registry.revokePassport.staticCall(), 'RecordMissing');
  await denied(registry.disablePolicy.staticCall(), 'RecordMissing');
  await denied(registry.renounceOwnership.staticCall(), 'OwnershipRenunciationDisabled');
  await send(registry.transferOwnership(another.address));
  assert.equal(await registry.owner(), owner.address);
  await send(registry.connect(another).acceptOwnership());
  assert.equal(await registry.owner(), another.address);
  await denied(registry.setIssuer.staticCall(signer.address, false), 'OwnableUnauthorizedAccount');
});

test('registry rejects direct BNB and nonzero value in a business call', async () => {
  await assert.rejects(provider.call({ from: agent.address, to: registry.target, value: 1n }));
  await assert.rejects(asAgent().registerPolicy.staticCall(policy(), { value: 1n }));
  assert.equal(await provider.getBalance(registry.target), 0n);
});

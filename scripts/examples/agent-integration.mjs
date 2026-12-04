// Node.js 22+. Constructs an unsigned approval proposal and stops after the review.
import { isIPv4 } from 'node:net';

const address = /^0x[0-9a-f]{40}$/i;
const hash = /^0x[0-9a-f]{64}$/i;
const [origin, wallet, token, spender] = process.argv.slice(2);

async function main() {
  const base = new URL(origin);
  const local = base.protocol === 'http:' && (isIPv4(base.hostname)&&base.hostname.startsWith('127.')||base.hostname==='[::1]');
  if (base.origin !== origin || base.username || base.password || !(base.protocol === 'https:' || local)) {
    throw new Error('Pass the HTTPS deployment origin or the local demo origin.');
  }
  const get = async (path, body) => {
    const response = await fetch(new URL(path, base), {
      method: body ? 'POST' : 'GET',
      headers: { accept:'application/json', ...(body ? {'content-type':'application/json'} : {}) },
      ...(body ? {body:JSON.stringify(body)} : {}),
      cache:'no-store', redirect:'error', signal:AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error('Guardian HTTP '+response.status);
    return response.json();
  };
  const config = await get('/v1/ui/config');
  const demo = wallet === '--demo';
  if (demo ? !(local && config.environment === 'LOCAL_MOCK' && config.chainId === 31337)
           : !(config.environment === 'BSC_MAINNET' && config.chainId === 56 && [wallet,token,spender].every(x=>address.test(x)))) {
    throw new Error('Usage: node agent-integration.mjs ORIGIN WALLET TOKEN SPENDER, or ORIGIN --demo on the local fixture.');
  }
  const proposal = demo ? {...config.demo.cases.unlimited} : {
    walletAddress:wallet.toLowerCase(), chainId:config.chainId, to:token.toLowerCase(), valueWei:'0',
    data:'0x095ea7b3'+spender.slice(2).toLowerCase().padStart(64,'0')+'f'.repeat(64)
  };
  const policy = await get('/v1/agent/policy?address='+encodeURIComponent(proposal.walletAddress));
  if (policy.status === 'ACTIVE' && policy.record?.hashVerified === true &&
      policy.chainId === proposal.chainId && policy.environment === config.environment) {
    proposal.policyVersion = policy.record.version;
    proposal.policyHash = policy.record.policyHash;
  }
  const result = await get('/v1/agent/precheck',proposal);
  const contextMatches = result.chainId === proposal.chainId && result.requestedChainId === proposal.chainId &&
    result.environment === config.environment && result.walletAddress === proposal.walletAddress.toLowerCase() &&
    result.to === proposal.to.toLowerCase() && result.valueWei === proposal.valueWei &&
    hash.test(result.proposalHash) && hash.test(result.resultHash) && result.broadcast === false &&
    (!proposal.policyHash || (result.policyHash === proposal.policyHash && result.policyVersion === proposal.policyVersion));
  const fresh = Date.parse(result.expiresAt) > Date.now();
  const stop = !contextMatches || !fresh || !proposal.policyHash || !hash.test(result.blockHash) ||
    result.decision !== 'ALLOW' || result.requiresHumanApproval !== false;
  console.log(JSON.stringify({
    environment:config.environment, decision:result.decision, action:stop?'STOP':'REVIEW_COMPLETE',
    reason:result.reasons?.[0]??null, proposalHash:result.proposalHash,
    requiresHumanApproval:result.requiresHumanApproval, expiresAt:result.expiresAt, broadcast:false
  },null,2));
}
main().catch(error => { console.error('STOP. '+error.message); process.exitCode=1; });

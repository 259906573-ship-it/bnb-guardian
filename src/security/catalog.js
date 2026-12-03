import { Interface } from 'ethers';
import { agentAddress } from '../agent-verify.js';
import { SecurityError } from './rpc.js';

export const TOKEN_SOURCE = 'https://github.com/pancakeswap/token-list/blob/main/src/tokens/pancakeswap-extended.json';
export const VENUS_SOURCE = 'https://docs-v4.venus.io/deployed-contracts/markets';
export const ORACLE_SOURCE = 'https://docs-v4.venus.io/deployed-contracts/oracles';
export const ROUTER_SOURCE = 'https://docs.pancakeswap.finance/welcome-to-pancakeswap/contact-us/faq/troubleshooting';
const entry = (address, symbol, decimals) => ({ address: agentAddress(address).toLowerCase(), symbol, decimals });
export const TOKENS = [
  entry('0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c','WBNB',18),
  entry('0x55d398326f99059ff775485246999027b3197955','USDT',18),
  entry('0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d','USDC',18)
];
export const VENUS = {
  comptroller:'0xfd36e2c2a6789db23113685031d7f16329158384',
  oracle:'0x6592b5de802159f3e74b2486b091d11a8256ab8a',
  markets:[
    { address:'0xa07c5b74c9b40447a954e1466938b865b6bbea36', symbol:'BNB', decimals:18, underlying:null },
    { address:'0xfd5840cd36d94d7229439859c0112a4185bc0255', symbol:'USDT', decimals:18, underlying:TOKENS[1].address },
    { address:'0xeca88125a5adbe82614ffc12d0db554e2e2867c8', symbol:'USDC', decimals:18, underlying:TOKENS[2].address }
  ]
};
export const ROUTER = '0x10ed43c718714eb63d5aa57b78b54704e256024e';
export const TOKEN_ABI = new Interface([
  'function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)',
  'function symbol() view returns(string)','function decimals() view returns(uint8)',
  'function transfer(address,uint256) returns(bool)','function approve(address,uint256) returns(bool)'
]);
export const WRAPPED_ABI = new Interface(['function deposit() payable','function withdraw(uint256)']);
export const MAX_UINT256 = (1n << 256n) - 1n;
export const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;

export function catalogFor(env, local) {
  if (!local) return {
    tokens: TOKENS, wrapped: TOKENS[0].address, venus: VENUS,
    pairs: TOKENS.flatMap(token => {
      const market = VENUS.markets.find(row => row.underlying === token.address);
      const router = { token: token.address, spender: ROUTER, name: 'PancakeSwap V2 Router', support: 'supported' };
      return market ? [router,{ token:token.address,spender:market.address,name:'Venus v'+market.symbol,support:'supported' }] : [router];
    })
  };
  if (!env.AGENT_LOCAL_TOKEN || !env.AGENT_LOCAL_SPENDER) return { tokens:[], pairs:[], wrapped:null, venus:null };
  const token = entry(env.AGENT_LOCAL_TOKEN,'MOCK',18);
  return { tokens:[token], wrapped:null, venus:null, pairs:[
    { token:token.address,spender:agentAddress(env.AGENT_LOCAL_SPENDER).toLowerCase(),name:'Local test spender',support:'supported' }
  ] };
}

export function reviewedExposure(env, now) {
  if (!env.AGENT_REVIEWED_EXPOSURE_JSON) return null;
  try {
    const config = JSON.parse(env.AGENT_REVIEWED_EXPOSURE_JSON);
    const observed = Date.parse(config.reviewedAt);
    if (!Array.isArray(config.entries) || config.entries.length > 2 || !config.entries.length ||
      new URL(config.source).protocol !== 'https:' || !Number.isFinite(observed) ||
      observed > now || now-observed > 30*86400_000) throw new Error();
    const entries = config.entries.map(row => {
      if (row.classification !== 'HIGH_RISK' && row.classification !== 'REVIEWED') throw new Error();
      return { address:agentAddress(row.address).toLowerCase(), classification:row.classification };
    }).sort((a,b) => cmp(a.address,b.address));
    if (new Set(entries.map(row=>row.address)).size !== entries.length) throw new Error();
    return { entries, source:config.source, reviewedAt:new Date(observed).toISOString() };
  } catch { throw new SecurityError('INVALID_EXPOSURE_CONFIGURATION'); }
}

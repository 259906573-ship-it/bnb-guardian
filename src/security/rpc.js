import { Interface } from 'ethers';
import { BSC_MAINNET_RPC } from '../agent-verify.js';

const METHODS = new Set(['eth_chainId','eth_getBlockByNumber','eth_getBalance','eth_getCode','eth_getStorageAt','eth_call']);
export class SecurityError extends Error {
  constructor(code) { super(code); this.code = code; }
}
export const rpcQuantity = value => {
  if (typeof value !== 'string' || !/^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(value) || value.length > 66) {
    throw new SecurityError('INVALID_RPC_QUANTITY');
  }
  return BigInt(value);
};
export const uintInput = value => {
  if (typeof value !== 'string' || !/^(0|[1-9]\d{0,77})$/.test(value) || BigInt(value) >= 1n << 256n) {
    throw new SecurityError('INVALID_UINT256');
  }
  return BigInt(value);
};

export function securitySettings(env = {}) {
  const local = env.AGENT_SECURITY_MODE === 'local';
  const chainId = local ? 31337 : 56;
  const url = new URL(local ? env.AGENT_SECURITY_LOCAL_RPC_URL : env.AGENT_MAINNET_RPC_URL || BSC_MAINNET_RPC);
  const loopback = ['127.0.0.1','localhost','[::1]'].includes(url.hostname);
  if (url.username || url.password || (local ? !loopback || url.protocol !== 'http:' : url.protocol !== 'https:')) {
    throw new SecurityError('INVALID_SECURITY_RPC');
  }
  return { local, chainId, url: url.href, environment: local ? 'LOCAL_MOCK' : 'BSC_MAINNET' };
}

async function rpcJson(response) {
  const limit=512*1024;
  const reader=response.body?.getReader();
  if(!reader)throw new SecurityError('RPC_MALFORMED');
  if(Number(response.headers.get('Content-Length'))>limit){
    await reader.cancel();
    throw new SecurityError('RPC_RESULT_TOO_LARGE');
  }
  const decoder=new TextDecoder();
  let size=0, raw='';
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>limit){
      await reader.cancel();
      throw new SecurityError('RPC_RESULT_TOO_LARGE');
    }
    raw+=decoder.decode(value,{stream:true});
  }
  try{return JSON.parse(raw+decoder.decode());}
  catch{throw new SecurityError('RPC_MALFORMED');}
}

export async function createSnapshot(env, { fetcher = fetch, now = Date.now } = {}) {
  const settings = securitySettings(env);
  const deadline = now() + 15_000;
  let calls = 0;
  // Bound concurrent requests and include retries in the shared call budget.
  let tail = Promise.resolve();
  let slots = 0;
  const waiting = [];
  async function transport(method, params, finalCheck) {
    if (!METHODS.has(method)) throw new SecurityError('RPC_METHOD_DENIED');
    const remaining = deadline - now();
    if (calls >= (finalCheck ? 45 : 44) || remaining <= 0) throw new SecurityError('RPC_BUDGET_EXHAUSTED');
    const id = ++calls;
    const signal = AbortSignal.timeout(Math.min(3600, remaining));
    try {
      const response = await fetcher(settings.url, {
        method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'manual', signal,
        body: JSON.stringify({ jsonrpc: '2.0', id, method, params })
      });
      if ([408,429,502,503,504].includes(response.status)) throw new SecurityError('RPC_TRANSIENT');
      if (response.status >= 300 && response.status < 400) throw new SecurityError('RPC_REDIRECT_DENIED');
      if (!response.ok) throw new SecurityError('RPC_HTTP_ERROR');
      const rpc = await rpcJson(response);
      if (rpc?.id !== id || rpc.jsonrpc !== '2.0') throw new SecurityError('RPC_MALFORMED');
      if (rpc.error) {
        const revert = method === 'eth_call' && (rpc.error.code === 3 || /^(execution reverted|vm execution error: revert)/i.test(rpc.error.message ?? ''));
        const transient = [-32005,-32016].includes(rpc.error.code);
        throw new SecurityError(revert ? 'RPC_CALL_REVERTED' : transient ? 'RPC_TRANSIENT' : 'RPC_REJECTED');
      }
      if (!Object.hasOwn(rpc, 'result')) throw new SecurityError('RPC_MALFORMED');
      return rpc.result;
    } catch (error) {
      if (error instanceof SecurityError) throw error;
      throw new SecurityError(signal.aborted ? 'RPC_TIMEOUT' : 'RPC_TRANSIENT');
    }
  }
  async function request(method, params = [], finalCheck = false) {
    if (slots >= 6) await new Promise(resolve => waiting.push(resolve));
    else slots += 1;
    try {
      try { return await transport(method, params, finalCheck); }
      catch (error) {
        if (!['RPC_TRANSIENT','RPC_TIMEOUT'].includes(error.code) || deadline - now() < 700) throw error;
        // Space retries from parallel requests apart without changing the block tag.
        tail = tail.then(() => new Promise(resolve => setTimeout(resolve, 140)));
        await tail;
        return await transport(method, params, finalCheck);
      }
    } finally {
      if (waiting.length) waiting.shift()();
      else slots -= 1;
    }
  }

  if (Number(rpcQuantity(await request('eth_chainId'))) !== settings.chainId) throw new SecurityError('RPC_CHAIN_MISMATCH');
  const block = await request('eth_getBlockByNumber', ['latest', false]);
  if (!block || !/^0x[0-9a-f]{64}$/i.test(block.hash)) throw new SecurityError('RPC_BLOCK_UNAVAILABLE');
  const blockNumber = Number(rpcQuantity(block.number)), blockTimestamp = Number(rpcQuantity(block.timestamp));
  if (blockNumber < 1 || !Number.isSafeInteger(blockNumber) || !Number.isSafeInteger(blockTimestamp)
    || (!settings.local && Math.abs(now() - blockTimestamp * 1000) > 120_000)) throw new SecurityError('RPC_BLOCK_UNAVAILABLE');
  const tag = block.number;
  const callRaw = (transaction) => request('eth_call', [transaction, tag]);
  return {
    ...settings, blockNumber, blockTimestamp, blockHash: block.hash.toLowerCase(),
    async balance(address) { return rpcQuantity(await request('eth_getBalance', [address, tag])); },
    async code(address) {
      const code = await request('eth_getCode', [address, tag]);
      if (typeof code !== 'string' || !/^0x(?:[0-9a-f]{2})*$/i.test(code)) throw new SecurityError('RPC_MALFORMED');
      return code;
    },
    async storage(address, slot) {
      const result = await request('eth_getStorageAt', [address, slot, tag]);
      if (typeof result !== 'string' || !/^0x[0-9a-f]{64}$/i.test(result)) throw new SecurityError('RPC_MALFORMED');
      return BigInt(result);
    },
    callRaw,
    async call(address, abi, method, args = []) {
      const iface = abi instanceof Interface ? abi : new Interface(abi);
      const data = await callRaw({ to: address, data: iface.encodeFunctionData(method, args) });
      if (typeof data !== 'string' || data.length > 14_000) throw new SecurityError('RPC_RESULT_TOO_LARGE');
      try { return iface.decodeFunctionResult(method, data); }
      catch { throw new SecurityError('RPC_INVALID_ABI_RESULT'); }
    },
    async confirmBlock() {
      const current = await request('eth_getBlockByNumber', [tag, false], true);
      if (current?.hash?.toLowerCase() !== block.hash.toLowerCase()) throw new SecurityError('RPC_BLOCK_CHANGED');
    }
  };
}

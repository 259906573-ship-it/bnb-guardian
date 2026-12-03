import { Interface } from 'ethers';
import { WAD } from '../chain.js';
import { assess } from '../risk.js';
import { ORACLE_SOURCE, VENUS_SOURCE, cmp } from './catalog.js';

const pool = new Interface([
  'function getAssetsIn(address) view returns(address[])',
  'function getAccountLiquidity(address) view returns(uint256,uint256,uint256)',
  'function markets(address) view returns(bool,uint256)',
  'function oracle() view returns(address)',
  'function mintedVAIs(address) view returns(uint256)'
]);
const marketABI = new Interface(['function getAccountSnapshot(address) view returns(uint256,uint256,uint256,uint256)', 'function underlying() view returns(address)']);
const oracleABI = new Interface(['function getUnderlyingPrice(address) view returns(uint256)']);

export async function scanVenus(rpc, catalog, address) {
  const config = catalog.venus;
  const root = {
    protocol:'VENUS_CORE', status:'UNKNOWN', sourceContract:config?.comptroller ?? null, oracle:null,
    sources:config ? [VENUS_SOURCE,ORACLE_SOURCE] : [], markets:[], unsupportedEnteredMarkets:[],
    liquidityStatus:'UNKNOWN', liquidityUsdWad:null, protocolShortfallUsdWad:null,
    liquidationRisk:'UNKNOWN', collateralUsdWad:null, weightedCollateralUsdWad:null, debtUsdWad:null,
    coverageRatioWad:null, blockNumber:rpc.blockNumber, updatedAt:new Date(rpc.blockTimestamp*1000).toISOString(),
    warning:null
  };
  if (!config) return { ...root,status:'UNAVAILABLE',warning:'NO_LOCAL_VENUS_FIXTURE' };
  try {
    const [enteredResult,liquidity,oracleResult,vaiResult,snapshots] = await Promise.all([
      rpc.call(config.comptroller,pool,'getAssetsIn',[address]),
      rpc.call(config.comptroller,pool,'getAccountLiquidity',[address]),
      rpc.call(config.comptroller,pool,'oracle'),
      rpc.call(config.comptroller,pool,'mintedVAIs',[address]),
      Promise.all(config.markets.map(async market => {
        try {
          const row = await rpc.call(market.address,marketABI,'getAccountSnapshot',[address]);
          if (row[0] !== 0n || (row[1] > 0n && row[3] === 0n)) throw new Error();
          return { market, receiptRaw:row[1], borrowRaw:row[2], exchangeRate:row[3] };
        } catch { return { market,error:'VENUS_MARKET_UNAVAILABLE' }; }
      }))
    ]);
    const entered = new Set(enteredResult[0].map(item=>item.toLowerCase()));
    root.unsupportedEnteredMarkets = [...entered].filter(item=>!config.markets.some(market=>market.address===item)).sort(cmp);
    root.oracle = oracleResult[0].toLowerCase();
    if (liquidity[0] === 0n) {
      root.liquidityUsdWad = liquidity[1].toString();
      root.protocolShortfallUsdWad = liquidity[2].toString();
      root.liquidityStatus = liquidity[2]>0n ? 'PROTOCOL_SHORTFALL' : 'NO_PROTOCOL_SHORTFALL';
      if (liquidity[2]>0n) root.liquidationRisk='PROTOCOL_SHORTFALL';
    }
    const validOracle = root.oracle === config.oracle;
    root.markets = await Promise.all(snapshots.map(async row=>{
      const { market } = row;
      const collateralEnabled = entered.has(market.address);
      const item = { ...market, market:market.address, collateralEnabled,
        suppliedRaw:null, borrowedRaw:null, priceUsdWadPerToken:null, collateralFactorWad:null,
        collateralUsdWad:null, weightedCollateralUsdWad:null, debtUsdWad:null, error:row.error ?? null };
      if (row.error) return item;
      const supplied = row.receiptRaw*row.exchangeRate/WAD;
      item.suppliedRaw=supplied.toString();
      item.borrowedRaw=row.borrowRaw.toString();
      if (supplied===0n && row.borrowRaw===0n) return { ...item,collateralUsdWad:'0',weightedCollateralUsdWad:'0',debtUsdWad:'0' };
      if (!validOracle) return { ...item,error:'VENUS_ORACLE_CHANGED' };
      try {
        const [marketConfig,price,underlying] = await Promise.all([
          rpc.call(config.comptroller,pool,'markets',[market.address]),
          rpc.call(root.oracle,oracleABI,'getUnderlyingPrice',[market.address]),
          market.underlying ? rpc.call(market.address,marketABI,'underlying') : [null]
        ]);
        if (!marketConfig[0] || marketConfig[1] > WAD || price[0] === 0n || (underlying[0]?.toLowerCase()??null)!==market.underlying) throw new Error();
        const suppliedUsd = supplied*price[0]/WAD;
        const pledged = collateralEnabled ? suppliedUsd : 0n;
        return { ...item, priceUsdWadPerToken:(price[0]*10n**BigInt(market.decimals)/WAD).toString(),
          collateralFactorWad:marketConfig[1].toString(), collateralUsdWad:pledged.toString(),
          weightedCollateralUsdWad:(pledged*marketConfig[1]/WAD).toString(),debtUsdWad:(row.borrowRaw*price[0]/WAD).toString() };
      } catch { return { ...item,error:'VENUS_MARKET_VALUATION_UNAVAILABLE' }; }
    }));
    if (!validOracle || liquidity[0]!==0n || vaiResult[0]!==0n || root.unsupportedEnteredMarkets.length || root.markets.some(row=>row.error)) {
      return { ...root,warning:!validOracle ? 'VENUS_ORACLE_CHANGED' : vaiResult[0]!==0n ? 'VENUS_VAI_DEBT_OUTSIDE_SCOPE' : 'VENUS_SCOPE_INCOMPLETE' };
    }
    const sum = field => root.markets.reduce((total,row)=>total+BigInt(row[field]),0n);
    const debt = sum('debtUsdWad'), weighted = sum('weightedCollateralUsdWad');
    const difference = weighted-debt-(liquidity[1]-liquidity[2]);
    const tolerance = 10n**12n + weighted/10n**12n;
    if (difference>tolerance || difference< -tolerance) return { ...root,warning:'VENUS_PROTOCOL_ACCOUNTING_MISMATCH' };
    const ratio = debt===0n ? null : weighted*WAD/debt;
    const hasPosition = root.markets.some(row=>row.suppliedRaw!=='0' || row.borrowedRaw!=='0');
    const risk = assess({ debtUsdWad:debt,weightedCollateralUsdWad:weighted,healthFactorWad:ratio });
    return { ...root, status:hasPosition ? 'KNOWN' : 'NOT_APPLICABLE',coverageRatioWad:ratio?.toString()??null,
      collateralUsdWad:sum('collateralUsdWad').toString(), weightedCollateralUsdWad:weighted.toString(),
      debtUsdWad:debt.toString(), guardianRisk:risk.status,
      liquidationRisk:liquidity[2]>0n ? 'PROTOCOL_SHORTFALL' : debt===0n ? 'NOT_APPLICABLE' : risk.action==='repay' ? 'NEAR_GUARDIAN_THRESHOLD' : 'NO_PROTOCOL_SHORTFALL' };
  } catch { return { ...root,warning:'VENUS_RPC_UNAVAILABLE' }; }
}

import { readFrozenRegistry } from './frozen-registry.js';
import solc from 'solc';

const dir=process.argv[2];
if(!dir||process.argv.length!==3)throw new Error('Usage: node scripts/deploy/verify-frozen-build.js RC_DIR');
const {standard,manifest,abi,bytecode,runtime}=await readFrozenRegistry(dir);
if(!solc.version().startsWith(manifest.compiler))throw new Error('SOLC_VERSION_MISMATCH');
const output=JSON.parse(solc.compile(standard));
const [source,name]=manifest.contract.split(':');
const built=output.contracts?.[source]?.[name];
if(!built||output.errors?.some(error=>error.severity==='error')||
   JSON.stringify(built.abi)!==JSON.stringify(abi)||
   '0x'+built.evm.bytecode.object!==bytecode||'0x'+built.evm.deployedBytecode.object!==runtime||
   JSON.stringify(built.evm.deployedBytecode.immutableReferences)!==JSON.stringify(manifest.runtimeImmutables)){
 throw new Error('INDEPENDENT_SOLC_MISMATCH');
}
console.log(JSON.stringify({compiler:solc.version(),abiMatched:true,creationMatched:true,runtimeTemplateMatched:true,immutablesMatched:true},null,2));

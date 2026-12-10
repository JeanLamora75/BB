import { readFileSync } from 'node:fs';
import { resolve, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const expected = Object.freeze({version:'18.7-3',major:18,platform:'win32',arch:'x64',provider:'EnterpriseDB',url:'https://get.enterprisedb.com/postgresql/postgresql-18.7-3-windows-x64-binaries.zip',sha256:'94467cc84fef454fd38706fe22596065bf3deab6e45e3514e8aeae5111db6523',archiveName:'postgresql-18.7-3-windows-x64-binaries.zip',maxBytes:450*1024*1024,host:'127.0.0.1',port:55433,database:'bb_spike',testDatabase:'bb_spike_test',authentication:'scram-sha-256',encoding:'UTF8',downloadRequiresConsent:true,autoUpdate:false});

export function validateDistribution(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== Object.keys(expected).length) throw new Error('Invalid distribution contract');
  for (const [key, required] of Object.entries(expected)) {
    if (!Object.hasOwn(value,key) || value[key] !== required) throw new Error(`Invalid distribution field: ${key}`);
  }
  return Object.freeze({...value});
}

export const distribution = validateDistribution(JSON.parse(readFileSync(new URL('./postgres-distribution.json',import.meta.url),'utf8')));

export function runtimePaths(projectRoot = fileURLToPath(new URL('../../',import.meta.url))) {
  if (typeof projectRoot !== 'string' || !isAbsolute(projectRoot)) throw new Error('Absolute project root required');
  const root = resolve(projectRoot,'.bb-data-studio-runtime');
  const archives = join(root,'archives');
  const binaries = join(root,'postgresql');
  const config = join(root,'config');
  const logs = join(root,'logs');
  return Object.freeze({root,archives,archive:join(archives,distribution.archiveName),binaries,bin:join(binaries,'bin'),pgdata:join(root,'pgdata'),config,manifest:join(config,'runtime.json'),logs,log:join(logs,'postgres.log'),staging:join(root,'staging'),recovery:join(root,'recovery')});
}

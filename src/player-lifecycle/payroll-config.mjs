import {readFile} from 'node:fs/promises';
import {validatePayrollConfig} from './payroll.mjs';
export async function loadPayrollConfig(){return validatePayrollConfig(JSON.parse(await readFile(new URL('../../data/references/player_career.json',import.meta.url),'utf8')).payroll);}

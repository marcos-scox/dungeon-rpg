/**
 * Exportação e importação de arquivos .json com verificação de integridade.
 */
import { cyrb53 } from '../core/encoding.js';
import { DB_STORES } from './database.js';
import { convertV1 } from './migration.js';
import { GAME_VERSION, SAVE_FORMAT, SAVE_FORMAT_VERSION } from './save-format.js';
import { sanitizeSettings, validateSnapshot } from './validation.js';

// lê o texto de um arquivo exportado e valida tudo antes de aceitar
export function parseSaveFile(text) {
  const fail = (...errors) => ({ ok: false, errors });
  let obj = null;
  try { obj = JSON.parse(text); } catch (e) { return fail('O arquivo não é um JSON válido. Ele pode estar corrompido ou incompleto.'); }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return fail('O conteúdo do arquivo não tem o formato esperado.');
  if (obj.format === SAVE_FORMAT) {
    const v = obj.formatVersion;
    if (!Number.isInteger(v)) return fail('O arquivo não informa a versão do formato de salvamento.');
    if (v > SAVE_FORMAT_VERSION) return fail(`Este salvamento foi criado por uma versão mais nova do jogo (formato ${v}; esta versão lê até o formato ${SAVE_FORMAT_VERSION}). Atualize a página e tente de novo.`);
    if (v < 2) return fail(`O formato ${v} não é suportado.`);   // formatos 2 (sem atlas) e 3 (sem raça) continuam aceitos
    if (!obj.data || typeof obj.data !== 'object') return fail('O arquivo não contém os dados da aventura.');
    if (typeof obj.checksum !== 'string' || obj.checksum !== 'cyrb53:' + cyrb53(JSON.stringify(obj.data))) return fail('A verificação de integridade falhou: o arquivo foi alterado ou está corrompido.');
    const res = validateSnapshot(obj.data);
    if (!res.ok) return fail(...res.errors);
    return { ok: true, data: res.data, warnings: res.warnings, from: 'formato ' + v, exportedAt: obj.exportedAt };
  }
  if (!obj.format && obj.v === 1 && obj.cls) {
    const res = validateSnapshot(convertV1(obj));
    if (!res.ok) return fail(...res.errors);
    return { ok: true, data: res.data, warnings: res.warnings, from: 'formato 1 (LocalStorage)' };
  }
  return fail('Este arquivo não é um salvamento de Crônicas de Umbra.');
}

export function buildExportFile(snap) {
  const data = {}; for (const k of DB_STORES) data[k] = snap[k];
  data.settings = data.settings || sanitizeSettings(null);
  data.atlas = snap.atlas || { floors: {} };
  const body = JSON.stringify(data);
  return { format: SAVE_FORMAT, formatVersion: SAVE_FORMAT_VERSION, gameVersion: GAME_VERSION, exportedAt: new Date().toISOString(), checksum: 'cyrb53:' + cyrb53(body), data };
}

/**
 * Bom dia com JESUS — sincronização com Google Planilhas
 * Cole este código em: Planilha > Extensões > Apps Script
 * Depois: Implantar > Nova implantação > App da Web
 *   Executar como: Eu | Quem pode acessar: Qualquer pessoa
 * O app já vem com o link embutido; só republique (Implantar > Gerenciar implantações > Nova versão) ao alterar este código.
 * Abas: Progresso (dados), Acessos (contagem anônima), Painel e Admin (fórmulas, criadas na planilha).
 * Linhas com '#rec' guardam o bloco cifrado do código de recuperação do PIN.
 */
const ABA = 'Progresso';
const PLANILHA_ID = '1T2Rl2JnDFpHRwj6gihXWpPv00N5dg6QhrUWdaIAaN18';
const CABECALHO = ['Usuário', 'Dia', 'Leitura', 'Lido em', 'Versículo', 'Reflexão', 'Atualizado em'];

function aba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(PLANILHA_ID);
  let s = ss.getSheetByName(ABA);
  if (!s) { s = ss.insertSheet(ABA); s.appendRow(CABECALHO); s.setFrozenRows(1); }
  return s;
}
const norm_ = x => String(x || '').trim().toLowerCase();
// impede que um texto começando com = + - @ vire fórmula na planilha
const txt_ = x => { const s = String(x || '').slice(0, 5000); return /^[=+\-@]/.test(s) ? "'" + s : s; };
const json_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

// GET ?ping=ID&v=11 -> contagem anônima de instalações (aba Acessos): primeiro acesso, último acesso e nº de dias com uso
function ping_(id, ver) {
  id = String(id || '').replace(/[^a-z0-9]/gi, '').slice(0, 32);
  if (id.length < 8) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(PLANILHA_ID);
  let s = ss.getSheetByName('Acessos');
  if (!s) { s = ss.insertSheet('Acessos'); s.appendRow(['Instalação', 'Primeiro acesso', 'Último acesso', 'Dias com uso', 'Versão']); s.setFrozenRows(1); }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ids = s.getRange(2, 1, Math.max(s.getLastRow() - 1, 1), 1).getValues().map(r => String(r[0]));
    const i = ids.indexOf(id), agora = new Date();
    if (i < 0) s.appendRow([id, agora, agora, 1, String(ver || '').slice(0, 8)]);
    else {
      const r = i + 2, ult = new Date(s.getRange(r, 3).getValue());
      const novoDia = ult.toDateString() !== agora.toDateString();
      s.getRange(r, 3).setValue(agora);
      if (novoDia) s.getRange(r, 4).setValue(Number(s.getRange(r, 4).getValue() || 0) + 1);
      s.getRange(r, 5).setValue(String(ver || '').slice(0, 8));
    }
  } finally { lock.releaseLock(); }
}

// GET ?user=Nome  -> devolve o progresso dessa pessoa
function doGet(e) {
  if (e && e.parameter && e.parameter.ping) { ping_(e.parameter.ping, e.parameter.v); return json_({ ok: true }); }
  const u = norm_(e && e.parameter && e.parameter.user);
  if (!u) return json_({ ok: true, app: 'Bom dia com JESUS' });
  const v = aba_().getDataRange().getValues();
  const read = {}, notes = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (norm_(r[0]) !== u) continue;
    const d = Number(r[1]);
    if (!d) continue;
    if (r[3]) read[d] = new Date(r[3]).getTime();
    if (r[4] || r[5]) notes[d] = { v: String(r[4] || ''), r: String(r[5] || '') };
  }
  return json_({ ok: true, read: read, notes: notes });
}

// POST {user, items:[{day, reading, read, v, r}]} -> grava/atualiza uma linha por pessoa e dia
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents);
    const user = String(b.user || '').trim().slice(0, 80);
    if (!user) return json_({ ok: false, erro: 'Informe o nome' });
    const s = aba_();
    const v = s.getDataRange().getValues();
    const idx = {};
    for (let i = 1; i < v.length; i++) idx[norm_(v[i][0]) + '|' + Number(v[i][1])] = i + 1;
    (b.items || []).slice(0, 400).forEach(it => {
      const day = Number(it.day);
      if (!(day >= 1 && day <= 365)) return;
      const key = norm_(user) + '|' + day;
      const row = [txt_(user), day, txt_(it.reading), it.read ? new Date(it.read) : '', txt_(it.v), txt_(it.r), new Date()];
      if (idx[key]) s.getRange(idx[key], 1, 1, row.length).setValues([row]);
      else { s.appendRow(row); idx[key] = s.getLastRow(); }
    });
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

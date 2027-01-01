/* แฟ้มเอกสาร: วางโค้ดนี้ใน Apps Script แล้ว Deploy เป็น Web app (Execute as: Me, Who has access: Anyone) */
var SHEET_ID = '15ICUUOIxgYoSWTFL9-J-uGJlVJLpekhAeJBH3YRs6ZU';
var KINDS = { receipt: 'ใบเสร็จ', loan: 'เอกสารใบเสร็จ', other: 'เอกสารอื่นๆ' };
var IMG = 'เอกสารแนบ', PDF = 'เอกสาร PDF';

// เรียกใช้ฟังก์ชันนี้ในหน้า Apps Script เมื่อทำลิงก์หลุดหรือโทรศัพท์หาย ทุกเครื่องจะต้องเชื่อมใหม่
function resetKey() { PropertiesService.getScriptProperties().deleteProperty('KEY'); }

function doGet() { return ContentService.createTextOutput('พร้อมใช้งาน คัดลอกลิงก์ของหน้านี้ไปวางในเว็บแฟ้มเอกสาร'); }

function doPost(e) {
  var out;
  try {
    var q = JSON.parse(e.postData.contents);
    out = { ok: true, data: handle_(q) };
  } catch (x) { out = { ok: false, error: String(x && x.message || x) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }

function handle_(q) {
  var p = PropertiesService.getScriptProperties(), key = String(q.k || '');
  if (key.length < 40) throw new Error('NOKEY');
  if (q.a === 'claim') {
    var l = LockService.getScriptLock(); l.waitLock(20000);
    try {
      var have = p.getProperty('KEY');
      if (have && have !== hash_(key)) throw new Error('CLAIMED');
      if (!have) p.setProperty('KEY', hash_(key));
    } finally { l.releaseLock(); }
    return true;
  }
  if (p.getProperty('KEY') !== hash_(key)) throw new Error('NOKEY');
  if (q.a === 'read') return readAll_();
  if (q.a === 'files') return files_();
  if (q.a === 'file') return file_(q.path);
  if (q.a === 'save' || q.a === 'delete') {
    var lock = LockService.getScriptLock(); lock.waitLock(30000);
    try {
      var c = CacheService.getScriptCache(), id = 'r' + String(q.rid).slice(0, 60);
      if (!c.get(id)) { if (q.a === 'save') save_(q); else delete_(q); c.put(id, '1', 21600); }
      SpreadsheetApp.flush();
      return readAll_();
    } finally { lock.releaseLock(); }
  }
  throw new Error('ไม่รู้จักคำสั่งนี้');
}

function sheet_(ss, kind) {
  if (!KINDS.hasOwnProperty(kind)) throw new Error('ไม่รู้จักประเภทเอกสาร');
  var s = ss.getSheetByName(KINDS[kind]);
  if (!s) throw new Error('ไม่พบชีตชื่อ “' + KINDS[kind] + '”');
  return s;
}
// วันที่ในชีตเก็บปีเป็น พ.ศ. ส่งเป็นเลขลำดับวันเพื่อไม่ให้เพี้ยนตามเขตเวลา
function norm_(rows, tz) {
  return rows.map(function (r) { return r.map(function (v) {
    if (!(v instanceof Date)) return v;
    var a = Utilities.formatDate(v, tz, 'yyyy-M-d').split('-');
    return Math.round(Date.UTC(+a[0], a[1] - 1, +a[2]) / 864e5) + 25569;
  }); });
}
function values_(ss, s) { return norm_(s.getDataRange().getValues(), ss.getSpreadsheetTimeZone()); }
function readAll_() {
  var ss = SpreadsheetApp.openById(SHEET_ID), o = {};
  for (var k in KINDS) o[k] = values_(ss, sheet_(ss, k));
  return o;
}
function guard_(rows, row, raw) {
  if (!(row > 1) || JSON.stringify(rows[row - 1]) !== JSON.stringify(raw)) throw new Error('CHANGED');
}
function save_(q) {
  var ss = SpreadsheetApp.openById(SHEET_ID), s = sheet_(ss, q.kind), rows = values_(ss, s), head = rows[0].map(function (h) { return String(h).replace(/\s+/g, ' ').trim(); });
  var row = q.row;
  if (row) guard_(rows, row, q.raw);
  else {
    row = rows.length;
    while (row > 1 && !rows[row - 1].some(function (v) { return v !== '' && v !== 0; })) row--;
    row++;
  }
  for (var h in q.cells) if (head.indexOf(h) < 0 && q.cells[h].v !== '') throw new Error('ชีตไม่มีคอลัมน์ “' + h + '”');
  if (q.file) { var up = upload_(q.kind, row, q.file); q.cells[up.col] = { t: 's', v: up.path }; }
  if (row > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), row - s.getMaxRows());
  for (h in q.cells) {
    var i = head.indexOf(h); if (i < 0) continue;
    var c = s.getRange(row, i + 1), x = q.cells[h];
    if (x.v === '' || x.v == null) c.clearContent();
    else if (x.t === 'n') c.setValue(Number(x.v));
    else if (x.t === 'd') { c.setNumberFormat('d/m/yyyy'); c.setValue(Number(x.v)); }
    else c.setValue("'" + x.v); // เก็บเป็นข้อความเสมอ ไม่ตีความเป็นสูตรหรือวันที่
  }
  if (!q.row && q.kind === 'loan') {
    var a = head.indexOf('ยอดผ่อนชำระ') + 1, b = head.indexOf('ดอกเบี้ยที่ต้องจ่าย') + 1, t = head.indexOf('เงินที่ชำระรวม') + 1;
    if (a && b && t) s.getRange(row, t).setFormula('=' + s.getRange(row, a).getA1Notation() + '+' + s.getRange(row, b).getA1Notation());
  }
}
function delete_(q) {
  var ss = SpreadsheetApp.openById(SHEET_ID), s = sheet_(ss, q.kind);
  guard_(values_(ss, s), q.row, q.raw);
  s.deleteRow(q.row);
}

/* ไฟล์ใน Drive: เปิดได้เฉพาะโฟลเดอร์ของระบบนี้ */
function folderNames_() { var o = []; for (var k in KINDS) o.push(KINDS[k] + '_Images', KINDS[k] + '_Files_'); return o; }
function files_() {
  var o = [];
  folderNames_().forEach(function (n) {
    var d = DriveApp.getFoldersByName(n);
    while (d.hasNext()) { var f = d.next().getFiles(); while (f.hasNext()) o.push(n + '/' + f.next().getName()); }
  });
  return o;
}
function file_(path) {
  var p = String(path).split('/'), name = p.pop(), dir = p.pop();
  if (folderNames_().indexOf(dir) < 0) throw new Error('เปิดไฟล์นอกโฟลเดอร์ของระบบไม่ได้');
  var d = DriveApp.getFoldersByName(dir);
  while (d.hasNext()) {
    var f = d.next().getFilesByName(name);
    if (f.hasNext()) { var x = f.next(), b = x.getBlob(); return { type: b.getContentType(), url: x.getUrl(), b64: Utilities.base64Encode(b.getBytes()) }; }
  }
  throw new Error('หาไฟล์นี้ใน Drive ไม่พบ');
}
function upload_(kind, row, file) {
  var pdf = file.type === 'application/pdf';
  if (!pdf && file.type !== 'image/jpeg') throw new Error('แนบได้เฉพาะรูปหรือ PDF');
  var dir = KINDS[kind] + (pdf ? '_Files_' : '_Images'), d = DriveApp.getFoldersByName(dir), to;
  if (d.hasNext()) to = d.next();
  else {
    var sib = DriveApp.getFoldersByName(KINDS[kind] + '_Images'), par = sib.hasNext() ? sib.next().getParents() : null;
    to = (par && par.hasNext() ? par.next() : DriveApp.getRootFolder()).createFolder(dir);
  }
  var name = row + '.' + (pdf ? PDF : IMG) + '.' + Utilities.formatDate(new Date(), 'UTC', 'HHmmss') + (pdf ? '.pdf' : '.jpg');
  to.createFile(Utilities.newBlob(Utilities.base64Decode(file.b64), file.type, name));
  return { path: dir + '/' + name, col: pdf ? PDF : IMG };
}

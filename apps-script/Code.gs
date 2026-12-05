// Мост «Google Drive → Карточки». Отдаёт приложению все словари из папки и её подпапок.
//
// Установка (один раз, 3 минуты):
// 1. Открыть https://script.google.com → «Новый проект», стереть всё и вставить этот файл.
// 2. Если папка называется иначе, поменять FOLDER ниже (можно вставить и ID папки из её адреса).
// 3. «Развернуть» → «Новое развёртывание» → тип «Веб-приложение»; «Запуск от имени»: я; «У кого есть доступ»: все.
// 4. Разрешить доступ к Диску (Google спросит один раз; «Дополнительные настройки» → «Перейти в проект»).
// 5. Скопировать адрес, который заканчивается на /exec, и вставить в Карточках: ⚙ → Google Drive.
// После правки кода: «Развернуть» → «Управление развёртываниями» → карандаш → «Версия: новая» (адрес не меняется).
//
// GET /exec → {ok, root, files:[{id, name, path:[папки от корня], mod, text}]}
// Понимает: .txt/.csv/.tsv, Google Документы, Google Таблицы (первые две колонки первого листа).
const FOLDER = 'Словарь испанский';

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function root() {
  try { return DriveApp.getFolderById(FOLDER); } catch (e) {}
  const it = DriveApp.getFoldersByName(FOLDER);
  if (!it.hasNext()) throw new Error('Не нашёл папку «' + FOLDER + '»');
  return it.next();
}

function text(f) {
  const t = f.getMimeType();
  if (t === MimeType.GOOGLE_DOCS) return DocumentApp.openById(f.getId()).getBody().getText();
  if (t === MimeType.GOOGLE_SHEETS) {
    const v = SpreadsheetApp.openById(f.getId()).getSheets()[0].getDataRange().getDisplayValues();
    return v.filter(r => r[0] && r[1]).map(r => r[0] + '\t' + r[1]).join('\n');
  }
  if (/^text\//.test(t) || /\.(txt|csv|tsv)$/i.test(f.getName())) return f.getBlob().getDataAsString('UTF-8');
  return null;
}

function walk(folder, path, files) {
  const fs = folder.getFiles();
  while (fs.hasNext()) {
    const f = fs.next(), tx = text(f);
    if (tx !== null) files.push({id: f.getId(), name: f.getName(), path: path, mod: f.getLastUpdated().getTime(), text: tx});
  }
  const ds = folder.getFolders();
  while (ds.hasNext()) { const d = ds.next(); walk(d, path.concat(d.getName()), files); }
}

function doGet() {
  try {
    const r = root(), files = [];
    walk(r, [], files);
    return out({ok: true, root: r.getName(), files: files});
  } catch (e) {
    return out({ok: false, error: String(e.message || e)});
  }
}

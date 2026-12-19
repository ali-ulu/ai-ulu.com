import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import {
  xmlText, unzip, readXlsx, readCsv, hostsFromRows, uniqueHosts, readHosts,
  reportLink, warmOne, resultLine, parseArgs, main,
} from "../scripts/checkup-warm.mjs";

// Writes a ZIP the way Excel does: local headers, then a central directory.
function zip(files, { store = false } = {}) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text, "utf8");
    const data = store ? raw : deflateRawSync(raw);
    const nameBuf = Buffer.from(name, "utf8");
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(store ? 0 : 8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, data);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(store ? 0 : 8, 10);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

const WORKBOOK = `<workbook xmlns:r="r"><sheets><sheet name="Notlar" sheetId="1" r:id="rId1"/><sheet name="Gonderim listesi" sheetId="2" r:id="rId2"/></sheets></workbook>`;
const RELS = `<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>`;
const SHARED = `<sst><si><t>isletme</t></si><si><t>website</t></si><si><r><t>Klinik </t></r><r><t>Ecem</t></r><rPh><t>x</t></rPh></si><si><t>http://www.psikologecem.com/</t></si><si><t>Ay &amp; Yıldız</t></si></sst>`;
const SHEET2 = `<worksheet><sheetData>
<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>
<row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2" t="s"><v>3</v></c></row>
<row r="3"><c r="A3" t="s"><v>4</v></c><c r="C3" t="inlineStr"><is><t>ayyildiz.com.tr</t></is></c></row>
<row r="4"><c r="A4" t="str"><v>Boş</v></c><c r="C4"/></row>
<row r="5"><c r="A5"><v>42</v></c><c r="C5" t="str"><v>WWW.PsikologEcem.com</v></c></row>
</sheetData></worksheet>`;
const SHEET1 = `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>not</t></is></c></row></sheetData></worksheet>`;
const XLSX_FILES = {
  "xl/workbook.xml": WORKBOOK,
  "xl/_rels/workbook.xml.rels": RELS,
  "xl/sharedStrings.xml": SHARED,
  "xl/worksheets/sheet1.xml": SHEET1,
  "xl/worksheets/sheet2.xml": SHEET2,
};

test("xmlText decodes named and numeric entities", () => {
  assert.equal(xmlText("a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos; &#287;&#x131; &bogus;"), `a & b <c> "d" 'e' ğı &bogus;`);
});

test("readXlsx reads the named sheet with shared, inline and rich-text strings", () => {
  for (const store of [false, true]) {
    const rows = readXlsx(zip(XLSX_FILES, { store }), "Gonderim listesi");
    assert.deepEqual(rows[0], ["isletme", "", "website"]);
    assert.deepEqual(rows[1], ["Klinik Ecem", "", "http://www.psikologecem.com/"]);
    assert.deepEqual(rows[2], ["Ay & Yıldız", "", "ayyildiz.com.tr"]);
    assert.equal(rows[4][0], "42");
  }
});

test("readXlsx defaults to the first sheet and names the sheets it has", () => {
  assert.deepEqual(readXlsx(zip(XLSX_FILES)), [["not"]]);
  assert.throws(() => readXlsx(zip(XLSX_FILES), "Yok"), /Notlar, Gonderim listesi/);
});

test("readXlsx falls back to sheet1 when the workbook has no sheet list", () => {
  assert.deepEqual(readXlsx(zip({ "xl/worksheets/sheet1.xml": SHEET1 })), [["not"]]);
  assert.throws(() => readXlsx(zip({ "xl/workbook.xml": "<workbook/>" })), /okunamadı/);
});

test("unzip rejects files that are not a ZIP or are damaged", () => {
  assert.throws(() => unzip(Buffer.from("website\nornek.com\n".repeat(3))), /zip/);
  const broken = zip(XLSX_FILES);
  const cdOffset = broken.readUInt32LE(broken.length - 22 + 16);
  broken.writeUInt32LE(0, cdOffset);
  assert.throws(() => unzip(broken), /Bozuk/);
  const odd = zip({ "a.xml": "x" }, { store: true });
  odd.writeUInt16LE(12, odd.readUInt32LE(odd.length - 22 + 16) + 10);
  assert.throws(() => unzip(odd)("a.xml"), /sıkıştırma/);
  assert.equal(unzip(odd)("yok.xml"), null);
});

test("readCsv handles quotes, BOM, CRLF and picks the delimiter", () => {
  assert.deepEqual(readCsv('\uFEFFisletme,website\r\n"Ay, Yıldız",ayyildiz.com.tr\r\n"Tırnak ""x""",b.com'), [
    ["isletme", "website"], ["Ay, Yıldız", "ayyildiz.com.tr"], ['Tırnak "x"', "b.com"],
  ]);
  assert.deepEqual(readCsv("isletme;website\nA;a.com\n"), [["isletme", "website"], ["A", "a.com"]]);
  assert.deepEqual(readCsv("site\ta\nx.com\ty"), [["site", "a"], ["x.com", "y"]]);
});

test("hostsFromRows finds the address column, dedupes and reports bad cells", () => {
  const rows = [["İşletme", "Website"], ["A", "https://www.a-klinik.com/iletisim"], ["B", "www.a-klinik.com"], ["C", "yok"], ["D", ""], ["E", "b.com.tr"]];
  assert.deepEqual(hostsFromRows(rows), { hosts: ["www.a-klinik.com", "b.com.tr"], skipped: ["yok"] });
  assert.deepEqual(hostsFromRows([["adres", "Site Adresi"], ["x", "c.com"]], "site adresi").hosts, ["c.com"]);
  assert.throws(() => hostsFromRows([["isletme", "telefon"]]), /İşletme|isletme, telefon/);
  assert.throws(() => hostsFromRows([]), /--column/);
});

test("uniqueHosts drops internal and malformed addresses", () => {
  assert.deepEqual(uniqueHosts(["localhost", "192.168.1.1", "a.com", "A.COM", null, "http://"]), { hosts: ["a.com"], skipped: ["localhost", "192.168.1.1", "http://"] });
});

test("readHosts reads xlsx, csv and plain text lists", async () => {
  const dir = await mkdtemp(join(tmpdir(), "warm-"));
  try {
    await writeFile(join(dir, "l.xlsx"), zip(XLSX_FILES));
    await writeFile(join(dir, "l.csv"), "isletme,website\nA,a.com\n");
    await writeFile(join(dir, "l.txt"), "\uFEFFa.com\n# yorum\nb.com  # not\n\nc.com\n");
    assert.deepEqual((await readHosts(join(dir, "l.xlsx"), { sheet: "Gonderim listesi" })).hosts, ["www.psikologecem.com", "ayyildiz.com.tr"]);
    assert.deepEqual((await readHosts(join(dir, "l.csv"))).hosts, ["a.com"]);
    assert.deepEqual((await readHosts(join(dir, "l.txt"))).hosts, ["a.com", "b.com", "c.com"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("reportLink points at the checkup page with the host encoded", () => {
  assert.equal(reportLink("https://ai-ulu.com/", "a.com"), "https://ai-ulu.com/checkup/?site=a.com");
});

const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

test("warmOne asks for the saved result unless forced", async () => {
  const urls = [];
  const fetchImpl = async (url) => { urls.push(url); return reply(200, { host: "a.com", score: 80, cached: true }); };
  const r = await warmOne("a.com", { fetchImpl });
  assert.equal(r.ok, true);
  assert.equal(urls[0], "https://ai-ulu.com/api/checkup?site=a.com");
  await warmOne("a.com", { fetchImpl, force: true, base: "http://localhost:8787/" });
  assert.equal(urls[1], "http://localhost:8787/api/checkup?site=a.com&fresh=1");
});

test("warmOne waits on the hourly limit and tries the same site again", async () => {
  const answers = [reply(429, { error: "sınır" }), reply(429, { error: "sınır" }), reply(200, { host: "a.com", score: 70, cached: false })];
  const waits = [];
  const logs = [];
  const r = await warmOne("a.com", { fetchImpl: async () => answers.shift(), sleepImpl: async (ms) => waits.push(ms), waitMs: 60000, log: (l) => logs.push(l) });
  assert.equal(r.ok, true);
  assert.deepEqual(waits, [60000, 60000]);
  assert.match(logs[0], /1 dakika/);
});

test("warmOne gives up after an hour of limit answers", async () => {
  let n = 0;
  const r = await warmOne("a.com", { fetchImpl: async () => { n += 1; return reply(429, { error: "Bir saatte en fazla 30 test" }); }, sleepImpl: async () => {} });
  assert.equal(r.ok, false);
  assert.equal(n, 14);
  assert.match(r.error, /30 test/);
});

test("warmOne reports server and connection errors", async () => {
  const bad = await warmOne("a.com", { fetchImpl: async () => reply(422, { error: "a.com adresi bulunamadı" }) });
  assert.deepEqual(bad, { host: "a.com", ok: false, error: "a.com adresi bulunamadı" });
  const noBody = await warmOne("a.com", { fetchImpl: async () => reply(503, null) });
  assert.equal(noBody.error, "HTTP 503");
  const down = await warmOne("a.com", { fetchImpl: async () => { throw new Error("ECONNRESET"); } });
  assert.match(down.error, /bağlantı hatası \(ECONNRESET\)/);
});

test("resultLine shows scores, where the result came from and the link", () => {
  const base = "https://ai-ulu.com";
  assert.equal(
    resultLine({ ok: true, data: { host: "a.com", score: 66, grade: "D", geo: { score: 50, grade: "E" }, cached: false } }, base),
    "a.com  site 66 (D)  GEO 50 (E)  yeni ölçüm  https://ai-ulu.com/checkup/?site=a.com",
  );
  assert.match(resultLine({ ok: true, data: { host: "a.com", score: 66, grade: "D", geo: null, cached: true, measured_at: "2026-12-19T10:00:00.000Z" } }, base), /GEO ölçülemedi  kayıtlı sonuç, 2026-12-19T10:00:00.000Z/);
  assert.match(resultLine({ ok: true, data: { host: "a.com", score: null, geo: null, cached: false } }, base), /kaydedilmedi/);
  assert.match(resultLine({ ok: true, data: { host: "a.com", score: 0, grade: "F", reachable: false, geo: null, cached: false } }, base), /site okunamadı/);
  assert.doesNotMatch(resultLine({ ok: true, data: { host: "a.com", score: 80, grade: "B", reachable: true, geo: null, cached: false } }, base), /okunamadı/);
  assert.equal(resultLine({ ok: false, host: "a.com", error: "x" }, base), "a.com  HATA: x");
});

test("parseArgs reads options and refuses unknown ones", () => {
  assert.deepEqual(parseArgs(["l.xlsx", "--column", "site", "--sheet", "S", "--force", "--dry-run", "--base", "http://x", "--wait", "5"]), {
    file: "l.xlsx", column: "site", sheet: "S", base: "http://x", force: true, dryRun: true, wait: 5,
  });
  assert.equal(parseArgs(["l.txt", "--wait", "abc"]).wait, 0);
  assert.throws(() => parseArgs(["--nope", "l.txt"]), /Bilinmeyen/);
  assert.throws(() => parseArgs([]), /Kullanım/);
});

test("main measures each site once and prints a summary", async () => {
  const dir = await mkdtemp(join(tmpdir(), "warm-"));
  try {
    const file = join(dir, "l.txt");
    await writeFile(file, "a.com\nb.com\nyok\nkapali.com\n");
    const out = [];
    const fetchImpl = async (url) => {
      const host = new URL(url).searchParams.get("site");
      if (host === "kapali.com") return reply(422, { error: "kapali.com adresi bulunamadı" });
      return reply(200, { host, score: 80, grade: "B", geo: { score: 70, grade: "C" }, cached: host === "a.com", measured_at: "2026-12-19T10:00:00.000Z" });
    };
    const { results } = await main([file], { fetchImpl, sleepImpl: async () => {}, print: (l) => out.push(l) });
    assert.equal(results.length, 3);
    assert.match(out[0], /3 site bulundu\. .*yok/);
    assert.match(out[1], /^1\/3 {2}a\.com {2}site 80 \(B\)/);
    assert.match(out[3], /HATA: kapali\.com adresi bulunamadı/);
    assert.equal(out.at(-1), "Bitti: 2 hazır (1 zaten kayıtlıydı), 0 site okunamadı, 1 hata.");

    const dry = [];
    const fetchNever = async () => { throw new Error("dry run must not call the site"); };
    await main([file, "--dry-run"], { fetchImpl: fetchNever, print: (l) => dry.push(l) });
    assert.deepEqual(dry.slice(1), [
      "a.com  https://ai-ulu.com/checkup/?site=a.com",
      "b.com  https://ai-ulu.com/checkup/?site=b.com",
      "kapali.com  https://ai-ulu.com/checkup/?site=kapali.com",
    ]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

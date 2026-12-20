const MONTHS: Record<string, number> = {
  // English
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
  // Türkçe
  oca: 0, ocak: 0, şub: 1, sub: 1, şubat: 1, mart: 2, nis: 3, nisan: 3, mayıs: 4, haz: 5, haziran: 5,
  tem: 6, temmuz: 6, ağu: 7, agu: 7, ağustos: 7, eyl: 8, eylül: 8, eki: 9, ekim: 9, kas: 10, kasım: 10,
  ara: 11, aralık: 11,
};

function month(name: string): number | undefined {
  const k = name.toLocaleLowerCase("tr").replace(/\.$/, "");
  return MONTHS[k] ?? MONTHS[k.slice(0, 3)];
}

function hour24(h: number, ampm?: string): number {
  if (!ampm) return h;
  const pm = /^(pm|ös|ö\.s\.)$/i.test(ampm);
  if (pm && h < 12) return h + 12;
  if (!pm && h === 12) return 0;
  return h;
}

/**
 * Instagram HTML dışa aktarımındaki tarih metnini çözer.
 * Örnekler: "Jan 05, 2024 10:21 am", "Oca 05, 2024 10:21 öö", "5 Ara 2024 14:18"
 */
export function parseExportDate(text: string): number | undefined {
  const t = text.trim().replace(/\s+/g, " ");
  const L = "A-Za-zÇĞİÖŞÜçğıöşü";

  // Ay Gün, Yıl Saat:Dakika [am/pm]
  let m = t.match(new RegExp(`([${L}]+)\\.? (\\d{1,2}),? (\\d{4}),?(?: (\\d{1,2}):(\\d{2})(?::\\d{2})? ?(am|pm|öö|ös)?)?`, "i"));
  if (m) {
    const mo = month(m[1]);
    if (mo !== undefined) {
      return new Date(+m[3], mo, +m[2], hour24(+(m[4] ?? 0), m[6]), +(m[5] ?? 0)).getTime();
    }
  }
  // Gün Ay Yıl Saat:Dakika
  m = t.match(new RegExp(`(\\d{1,2}) ([${L}]+)\\.? (\\d{4}),?(?: (\\d{1,2}):(\\d{2})(?::\\d{2})? ?(am|pm|öö|ös)?)?`, "i"));
  if (m) {
    const mo = month(m[2]);
    if (mo !== undefined) {
      return new Date(+m[3], mo, +m[1], hour24(+(m[4] ?? 0), m[6]), +(m[5] ?? 0)).getTime();
    }
  }
  // 21.12.2024 14:18
  m = t.match(/(\d{1,2})[./](\d{1,2})[./](\d{4})(?:,? (\d{1,2}):(\d{2}))?/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 0), +(m[5] ?? 0)).getTime();

  const p = Date.parse(t);
  return Number.isNaN(p) ? undefined : p;
}

const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });

export function formatDate(a: { timestamp?: number; dateText?: string }): string {
  if (a.timestamp) return fmt.format(a.timestamp);
  return a.dateText ?? "—";
}

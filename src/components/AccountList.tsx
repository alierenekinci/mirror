import { useMemo, useState } from "react";
import { ArrowDownAZ, Check, Copy, Download, ExternalLink, Search } from "lucide-react";
import type { Account } from "../lib/types";
import { formatDate } from "../lib/dates";
import { toCsv } from "../lib/analysis";

type Sort = "new" | "old" | "az" | "za";
const PAGE = 100;

const HUES = [12, 32, 330, 280, 250, 200, 160];
function hue(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return HUES[h % HUES.length];
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface Props {
  title: string;
  description?: string;
  accounts: Account[];
  fileSlug: string;
}

export default function AccountList({ title, description, accounts, fileSlug }: Props) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [limit, setLimit] = useState(PAGE);
  const [copied, setCopied] = useState(false);
  const hasDates = accounts.some((a) => a.timestamp);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/^@/, "");
    const list = needle ? accounts.filter((a) => a.username.toLowerCase().includes(needle)) : [...accounts];
    const byName = (a: Account, b: Account) => a.username.localeCompare(b.username, "tr");
    list.sort((a, b) => {
      switch (sort) {
        case "az": return byName(a, b);
        case "za": return byName(b, a);
        case "old": return (a.timestamp ?? Infinity) - (b.timestamp ?? Infinity) || byName(a, b);
        default: return (b.timestamp ?? -Infinity) - (a.timestamp ?? -Infinity) || byName(a, b);
      }
    });
    return list;
  }, [accounts, q, sort]);

  async function copy() {
    await navigator.clipboard.writeText(rows.map((a) => a.username).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="card border border-base-300 bg-base-100 shadow-sm">
      <div className="card-body gap-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="card-title">
              {title} <span className="badge badge-neutral">{accounts.length.toLocaleString("tr")}</span>
            </h2>
            {description && <p className="text-sm opacity-70">{description}</p>}
          </div>
          <div className="join">
            <button className="btn btn-sm join-item" onClick={copy} disabled={!rows.length}>
              {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
              <span className="hidden sm:inline">{copied ? "Kopyalandı" : "Kopyala"}</span>
            </button>
            <button
              className="btn btn-sm join-item"
              disabled={!rows.length}
              onClick={() => download(`${fileSlug}.csv`, toCsv(rows))}
            >
              <Download className="size-4" /> <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="input input-bordered flex-1">
            <Search className="size-4 opacity-50" />
            <input
              type="search"
              placeholder="Kullanıcı adı ara…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLimit(PAGE);
              }}
            />
            {q && <span className="text-xs opacity-60">{rows.length}</span>}
          </label>
          <label className="select sm:w-56">
            <ArrowDownAZ className="size-4 opacity-50" />
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              {hasDates && <option value="new">En yeni önce</option>}
              {hasDates && <option value="old">En eski önce</option>}
              <option value="az">A → Z</option>
              <option value="za">Z → A</option>
            </select>
          </label>
        </div>

        {rows.length === 0 ? (
          <div className="py-12 text-center opacity-60">
            {accounts.length ? "Aramanla eşleşen hesap yok." : "Bu listede kimse yok. 🎉"}
          </div>
        ) : (
          <ul className="list rounded-box border border-base-300">
            {rows.slice(0, limit).map((a) => (
              <li key={a.username} className="list-row items-center py-2.5 hover:bg-base-200/60">
                <div
                  className="grid size-10 place-items-center rounded-full text-sm font-bold text-white uppercase"
                  style={{ background: `oklch(65% 0.17 ${hue(a.username)})` }}
                  aria-hidden
                >
                  {a.username.replace(/[._]/g, "").slice(0, 2) || "?"}
                </div>
                <div className="min-w-0">
                  <a
                    href={a.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="link-hover block truncate font-semibold"
                  >
                    @{a.username}
                  </a>
                  <div className="text-xs opacity-60">{formatDate(a)}</div>
                </div>
                <a
                  href={a.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn btn-ghost btn-sm btn-square"
                  aria-label={`${a.username} profilini aç`}
                >
                  <ExternalLink className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        )}
        {rows.length > limit && (
          <button className="btn btn-outline btn-sm self-center" onClick={() => setLimit(limit + PAGE * 5)}>
            Daha fazla göster ({(rows.length - limit).toLocaleString("tr")} kaldı)
          </button>
        )}
      </div>
    </section>
  );
}

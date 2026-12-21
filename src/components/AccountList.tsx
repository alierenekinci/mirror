import { useMemo, useState, type ReactNode } from "react";
import { Check, ChevronRight, Copy, Download, Search } from "lucide-react";
import type { Account } from "@/lib/types";
import { formatDate } from "@/lib/dates";
import { toCsv } from "@/lib/analysis";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState } from "./shared";
import { fmt } from "@/lib/utils";

type Sort = "new" | "old" | "az" | "za" | "meta";
const PAGE = 60;

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface Props {
  title: string;
  description?: string;
  accounts: Account[];
  fileSlug: string;
  /** Satırın sağında gösterilecek ek bilgi (ör. etkileşim sayısı). */
  meta?: (a: Account) => ReactNode;
  /** "meta" sıralaması için sayı. */
  metaValue?: (a: Account) => number;
  metaSortLabel?: string;
}

export default function AccountList({ title, description, accounts, fileSlug, meta, metaValue, metaSortLabel }: Props) {
  const hasDates = accounts.some((a) => a.timestamp);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>(hasDates ? "new" : "az");
  const [limit, setLimit] = useState(PAGE);
  const [copied, setCopied] = useState(false);

  const rows = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase("tr").replace(/^@/, "");
    const list = needle
      ? accounts.filter((a) => a.username.toLowerCase().includes(needle) || a.name?.toLocaleLowerCase("tr").includes(needle))
      : [...accounts];
    const byName = (a: Account, b: Account) => a.username.localeCompare(b.username, "tr");
    list.sort((a, b) => {
      switch (sort) {
        case "az": return byName(a, b);
        case "za": return byName(b, a);
        case "meta": return (metaValue?.(b) ?? 0) - (metaValue?.(a) ?? 0) || byName(a, b);
        case "old": return (a.timestamp ?? Infinity) - (b.timestamp ?? Infinity) || byName(a, b);
        default: return (b.timestamp ?? -Infinity) - (a.timestamp ?? -Infinity) || byName(a, b);
      }
    });
    return list;
  }, [accounts, q, sort, metaValue]);

  async function copy() {
    await navigator.clipboard.writeText(rows.map((a) => a.username).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card className="gap-4 pb-2">
      <div className="flex flex-wrap items-start justify-between gap-3 px-6">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold tracking-tight">
            {title} <span className="font-normal text-muted-foreground tabular-nums">{fmt(accounts.length)}</span>
          </h3>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={copy} disabled={!rows.length}>
            {copied ? <Check className="text-success" /> : <Copy />}
            {copied ? "Kopyalandı" : "Kopyala"}
          </Button>
          <Button variant="ghost" size="sm" disabled={!rows.length} onClick={() => download(`${fileSlug}.csv`, toCsv(rows))}>
            <Download /> CSV
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 px-6 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            className="pl-10"
            placeholder="Ara"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setLimit(PAGE);
            }}
          />
        </div>
        <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
          <SelectTrigger className="sm:w-52" aria-label="Sırala">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {metaValue && <SelectItem value="meta">{metaSortLabel ?? "En çok etkileşim"}</SelectItem>}
            {hasDates && <SelectItem value="new">En yeni</SelectItem>}
            {hasDates && <SelectItem value="old">En eski</SelectItem>}
            <SelectItem value="az">A’dan Z’ye</SelectItem>
            <SelectItem value="za">Z’den A’ya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <EmptyState>{accounts.length ? "Aramanla eşleşen hesap yok." : "Bu listede kimse yok."}</EmptyState>
      ) : (
        <ul className="px-3">
          {rows.slice(0, limit).map((a) => (
            <li key={a.username}>
              <a
                href={a.href}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-accent/60"
              >
                <Avatar name={a.name || a.username} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium">{a.name || `@${a.username}`}</div>
                  <div className="truncate text-[13px] text-muted-foreground">
                    {a.name ? `@${a.username} · ` : ""}
                    {formatDate(a)}
                  </div>
                </div>
                {meta?.(a)}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {rows.length > limit && (
        <div className="flex justify-center pb-4">
          <Button variant="secondary" size="sm" onClick={() => setLimit(limit + PAGE * 4)}>
            Daha fazla göster · {fmt(rows.length - limit)}
          </Button>
        </div>
      )}
    </Card>
  );
}

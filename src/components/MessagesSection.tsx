import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Lock, Search, Users } from "lucide-react";
import type { MessageStats } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, ChartTooltip, EmptyState, Legend, StatStrip, monthLabel } from "./shared";
import { fmt } from "@/lib/utils";

const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const DAYS_LONG = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const monthYear = new Intl.DateTimeFormat("tr-TR", { month: "short", year: "numeric" });

const axis = { tickLine: false, axisLine: false, tick: { fontSize: 11, fill: "var(--muted-foreground)" } } as const;

export default function MessagesSection({ stats }: { stats: MessageStats }) {
  const hasMe = !!stats.me;
  const busiestHour = stats.hours.indexOf(Math.max(...stats.hours));
  const busiestDay = stats.weekdays.indexOf(Math.max(...stats.weekdays));
  const hours = stats.hours.map((count, h) => ({ h: String(h).padStart(2, "0"), count }));
  const days = stats.weekdays.map((count, i) => ({ d: DAYS[i], count }));
  const names = { mine: "Gönderdiğin", theirs: hasMe ? "Aldığın" : "Mesaj", count: "Mesaj" };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2 rounded-2xl bg-secondary/70 px-4 py-3 text-[13px] text-muted-foreground">
        <Lock className="size-4 shrink-0" />
        Mesaj içeriklerin okunmadı. Sadece kimin, ne zaman yazdığı sayıldı.
      </div>

      <StatStrip
        items={[
          { id: "total", label: "Toplam mesaj", value: stats.total },
          ...(hasMe
            ? [
                { id: "mine", label: "Gönderdiğin", value: stats.mine },
                { id: "theirs", label: "Aldığın", value: stats.total - stats.mine },
              ]
            : []),
          { id: "convs", label: "Konuşma", value: stats.conversations.length },
          { id: "groups", label: "Grup", value: stats.conversations.filter((c) => c.isGroup).length },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>Aylık mesajlaşma</CardTitle>
          <CardDescription>
            En hareketli saat <b className="font-medium text-foreground">{String(busiestHour).padStart(2, "0")}:00</b>, en
            hareketli gün <b className="font-medium text-foreground">{DAYS_LONG[busiestDay]}</b>
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthly} margin={{ left: -16, right: 4, top: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" {...axis} minTickGap={24} tickFormatter={(m: string) => monthLabel(m)} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.6 }}
                  content={<ChartTooltip names={names} labelFormatter={(m) => monthLabel(m, true)} />}
                />
                <Bar dataKey="mine" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="theirs" stackId="a" fill="var(--chart-6)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {hasMe && (
            <Legend
              items={[
                { label: "Gönderdiğin", color: "var(--chart-1)" },
                { label: "Aldığın", color: "var(--chart-6)" },
              ]}
            />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Günün saatleri</CardTitle>
          </CardHeader>
          <CardContent className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hours} margin={{ left: -24, right: 0 }}>
                <XAxis dataKey="h" {...axis} interval={2} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.6 }} content={<ChartTooltip names={names} labelFormatter={(h) => `${h}:00`} />} />
                <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Haftanın günleri</CardTitle>
          </CardHeader>
          <CardContent className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days} margin={{ left: -24, right: 0 }}>
                <XAxis dataKey="d" {...axis} />
                <YAxis {...axis} allowDecimals={false} />
                <Tooltip cursor={{ fill: "var(--accent)", opacity: 0.6 }} content={<ChartTooltip names={names} />} />
                <Bar dataKey="count" fill="var(--chart-5)" radius={[4, 4, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <ConversationList stats={stats} />
    </div>
  );
}

function ConversationList({ stats }: { stats: MessageStats }) {
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(25);
  const rows = useMemo(() => {
    const n = q.trim().toLocaleLowerCase("tr");
    return stats.conversations
      .map((c, i) => ({ ...c, rank: i + 1 }))
      .filter((c) => !n || c.title.toLocaleLowerCase("tr").includes(n) || c.participants.some((p) => p.toLocaleLowerCase("tr").includes(n)));
  }, [stats.conversations, q]);
  const max = stats.conversations[0]?.total ?? 1;

  return (
    <Card className="gap-4 pb-2">
      <CardHeader>
        <CardTitle>En çok yazıştıkların</CardTitle>
        {stats.me && <CardDescription>Çubuktaki koyu kısım senin gönderdiğin mesajlar.</CardDescription>}
      </CardHeader>
      <div className="relative px-6">
        <Search className="pointer-events-none absolute top-1/2 left-9.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" className="pl-10" placeholder="Ara" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {rows.length === 0 ? (
        <EmptyState>Sonuç yok.</EmptyState>
      ) : (
        <ol className="px-3">
          {rows.slice(0, limit).map((c) => {
            const share = c.total ? Math.round((c.mine / c.total) * 100) : 0;
            return (
              <li key={c.id} className="flex items-center gap-3 rounded-2xl px-3 py-2.5">
                <span className="w-6 shrink-0 text-right text-[13px] font-medium text-muted-foreground tabular-nums">{c.rank}</span>
                {c.isGroup ? (
                  <div className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary">
                    <Users className="size-4 text-muted-foreground" />
                  </div>
                ) : (
                  <Avatar name={c.title} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-medium">{c.title}</span>
                    {c.isGroup && <Badge variant="secondary">Grup</Badge>}
                  </div>
                  <div className="mt-1.5 flex h-1 overflow-hidden rounded-full bg-secondary" style={{ width: `${Math.max(8, (c.total / max) * 100)}%` }}>
                    {stats.me ? (
                      <>
                        <div className="h-full bg-primary" style={{ width: `${share}%` }} />
                        <div className="h-full flex-1 bg-chart-6/70" />
                      </>
                    ) : (
                      <div className="h-full flex-1 bg-primary/70" />
                    )}
                  </div>
                  <div className="mt-1 truncate text-xs text-muted-foreground">
                    {c.first && c.last ? `${monthYear.format(c.first)} – ${monthYear.format(c.last)}` : ""}
                    {stats.me ? ` · %${share} sen` : ""}
                  </div>
                </div>
                <span className="text-lg font-semibold tabular-nums">{fmt(c.total)}</span>
              </li>
            );
          })}
        </ol>
      )}
      {rows.length > limit && (
        <div className="flex justify-center pb-4">
          <Button variant="secondary" size="sm" onClick={() => setLimit(limit + 50)}>
            Daha fazla göster · {fmt(rows.length - limit)}
          </Button>
        </div>
      )}
    </Card>
  );
}

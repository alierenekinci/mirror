import { useMemo, useState } from "react";
import { GitCompareArrows, X } from "lucide-react";
import type { Account, AccountInteractions, ListKey, Lists } from "@/lib/types";
import { LIST_LABELS } from "@/lib/types";
import { analyze, compare } from "@/lib/analysis";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AccountList from "./AccountList";
import Dropzone from "./Dropzone";
import { StatStrip, type StatItem } from "./shared";
import { cn, fmt } from "@/lib/utils";

interface View {
  id: string;
  title: string;
  description: string;
  accounts: Account[];
}

const EXTRA_DESC: Partial<Record<ListKey, string>> = {
  pending: "Gönderdiğin ve henüz kabul edilmemiş takip istekleri.",
  recentRequests: "Son zamanlarda gönderdiğin takip istekleri.",
  receivedRequests: "Sana gelen ve yanıtlanmamış takip istekleri.",
  recentlyUnfollowed: "Instagram’ın kaydettiği, yakın zamanda takipten çıktığın hesaplar.",
  removedSuggestions: "Önerilerden kaldırdığın hesaplar.",
  closeFriends: "Yakın arkadaşlar listen.",
  blocked: "Engellediğin hesaplar.",
  restricted: "Kısıtladığın hesaplar.",
  hideStoryFrom: "Hikâyelerini gizlediğin hesaplar.",
};

interface CompareProps {
  older: Lists | null;
  onCompare: (files: File[]) => void;
  clearCompare: () => void;
}

interface Props {
  lists: Lists;
  app: "instagram" | "threads";
  interactions?: Map<string, AccountInteractions>;
  compare?: CompareProps;
}

const latest = (l: Lists) => Math.max(0, ...Object.values(l).flat().map((x) => x?.timestamp ?? 0));

export default function FollowSection({ lists, app, interactions, compare: cmp }: Props) {
  const a = useMemo(() => analyze(lists), [lists]);
  const diff = useMemo(() => {
    if (!cmp?.older) return null;
    return latest(cmp.older) > latest(lists) ? compare(lists, cmp.older) : compare(cmp.older, lists);
  }, [cmp?.older, lists]);

  const where = app === "threads" ? "Threads’te " : "";
  const main: View[] = [
    { id: "notFollowingBack", title: "Geri takip etmeyenler", accounts: a.notFollowingBack, description: `${where}Takip ettiğin ama seni takip etmeyen hesaplar.` },
    { id: "fans", title: "Hayranların", accounts: a.fans, description: `${where}Seni takip eden ama senin takip etmediğin hesaplar.` },
    { id: "mutual", title: "Karşılıklı", accounts: a.mutual, description: "Birbirinizi takip ettiğiniz hesaplar." },
    { id: "followers", title: "Takipçiler", accounts: lists.followers ?? [], description: "Seni takip eden tüm hesaplar." },
    { id: "following", title: "Takip edilenler", accounts: lists.following ?? [], description: "Senin takip ettiğin tüm hesaplar." },
  ];
  const extras: View[] = (Object.keys(LIST_LABELS) as ListKey[])
    .filter((k) => k !== "followers" && k !== "following" && lists[k]?.length)
    .map((k) => ({ id: k, title: LIST_LABELS[k], accounts: lists[k]!, description: EXTRA_DESC[k] ?? "" }));
  const diffViews: View[] = diff
    ? [
        { id: "lostFollowers", title: "Seni takipten çıkanlar", accounts: diff.lostFollowers, description: "Eski yedekte takipçin olan ama artık olmayan hesaplar (takipten çıkan, hesabını kapatan ya da seni engelleyen)." },
        { id: "newFollowers", title: "Yeni takipçiler", accounts: diff.newFollowers, description: "Eski yedekten sonra seni takip etmeye başlayanlar." },
        { id: "unfollowedByYou", title: "Takipten çıktıkların", accounts: diff.unfollowedByYou, description: "Eski yedekte takip ettiğin ama artık etmediğin hesaplar." },
        { id: "newFollowing", title: "Yeni takip ettiklerin", accounts: diff.newFollowing, description: "Eski yedekten sonra takip etmeye başladığın hesaplar." },
      ]
    : [];

  const all = [...main, ...extras, ...diffViews];
  const [activeId, setActiveId] = useState(main[0].id);
  const active = all.find((v) => v.id === activeId) ?? main[0];

  const stats: StatItem[] = main.map((v) => ({
    id: v.id,
    label: v.title,
    value: v.accounts.length,
    tone: v.id === "notFollowingBack" && v.accounts.length ? "text-destructive" : undefined,
  }));

  const metaValue = interactions ? (acc: Account) => interactions.get(acc.username.toLowerCase())?.total ?? 0 : undefined;
  const meta = interactions
    ? (acc: Account) => {
        const n = interactions.get(acc.username.toLowerCase())?.total ?? 0;
        return n ? (
          <Badge variant="secondary" title="Bu hesapla toplam etkileşimin (beğeni, yorum, hikâye)">
            {fmt(n)} etkileşim
          </Badge>
        ) : null;
      }
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      {(!lists.followers || !lists.following) && (
        <div className="rounded-2xl bg-warning/12 px-4 py-3 text-sm">
          {!lists.followers && "Takipçi dosyası bulunamadı. "}
          {!lists.following && "Takip edilenler dosyası bulunamadı. "}
          Dışa aktarımda “Takipçiler ve takip edilenler” seçili olmalı.
        </div>
      )}

      <StatStrip items={stats} active={active.id} onSelect={setActiveId} />

      {extras.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[13px] text-muted-foreground">Diğer listeler</span>
          {extras.map((v) => (
            <button
              key={v.id}
              onClick={() => setActiveId(v.id)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors",
                v.id === active.id ? "bg-foreground text-background" : "bg-card ring-1 ring-border hover:bg-accent",
              )}
            >
              {v.title}
              <span className="tabular-nums opacity-60">{fmt(v.accounts.length)}</span>
            </button>
          ))}
        </div>
      )}

      {cmp && (
        <Card className="gap-4 py-5">
          <div className="flex items-center justify-between gap-2 px-6">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-full bg-secondary">
                <GitCompareArrows className="size-4" />
              </div>
              <div>
                <div className="font-semibold">Eski bir yedekle karşılaştır</div>
                <div className="text-[13px] text-muted-foreground">Kim gitti, kim geldi?</div>
              </div>
            </div>
            {cmp.older && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  cmp.clearCompare();
                  if (diffViews.some((d) => d.id === activeId)) setActiveId(main[0].id);
                }}
              >
                <X /> Kaldır
              </Button>
            )}
          </div>
          <div className="px-6">
            {diff ? (
              <StatStrip
                className="ring-0 bg-secondary/60"
                items={diffViews.map((v) => ({ id: v.id, label: v.title, value: v.accounts.length }))}
                active={active.id}
                onSelect={setActiveId}
              />
            ) : (
              <Dropzone compact onFiles={cmp.onCompare}>
                <p className="max-w-md text-sm text-muted-foreground">
                  Daha önce indirdiğin bir Instagram yedeğini yükle; seni takipten çıkanları ve yeni takipçileri görelim.
                </p>
              </Dropzone>
            )}
          </div>
        </Card>
      )}

      <AccountList
        key={`${app}-${active.id}`}
        title={active.title}
        description={active.description}
        accounts={active.accounts}
        fileSlug={`${app}-${active.id}`}
        meta={meta}
        metaValue={metaValue}
      />
    </div>
  );
}

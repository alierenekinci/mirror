import { useMemo, useState, type ReactNode } from "react";
import {
  GitCompareArrows, Heart, History, RotateCcw, UserCheck, UserMinus, UserPlus, Users, UserX, X,
} from "lucide-react";
import type { Account, ListKey, ParsedExport } from "../lib/types";
import { LIST_LABELS } from "../lib/types";
import { analyze, compare } from "../lib/analysis";
import AccountList from "./AccountList";
import Dropzone from "./Dropzone";

interface View {
  id: string;
  title: string;
  description: string;
  accounts: Account[];
  icon: ReactNode;
  tone: string;
}

interface Props {
  data: ParsedExport;
  older: ParsedExport | null;
  onCompare: (files: File[]) => void;
  clearCompare: () => void;
  comparing: boolean;
  onReset: () => void;
}

const EXTRA_DESC: Partial<Record<ListKey, string>> = {
  pending: "Gönderdiğin ve henüz kabul edilmemiş takip istekleri.",
  recentRequests: "Son zamanlarda gönderdiğin takip istekleri.",
  recentlyUnfollowed: "Instagram'ın kaydettiği, yakın zamanda takipten çıktığın hesaplar.",
  removedSuggestions: "Önerilerden kaldırdığın hesaplar.",
  closeFriends: "Yakın arkadaşlar listen.",
  blocked: "Engellediğin hesaplar.",
  restricted: "Kısıtladığın hesaplar.",
  hideStoryFrom: "Hikâyelerini gizlediğin hesaplar.",
};

function StatCard({ v, active, onClick }: { v: View; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`card border text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
        active ? "border-primary bg-primary/10 ring-2 ring-primary/30" : "border-base-300 bg-base-100"
      }`}
    >
      <div className="card-body gap-1 p-4">
        <div className={`flex items-center gap-2 text-sm font-medium ${v.tone}`}>
          {v.icon}
          <span className="truncate">{v.title}</span>
        </div>
        <div className="text-3xl font-extrabold tabular-nums">{v.accounts.length.toLocaleString("tr")}</div>
      </div>
    </button>
  );
}

export default function Dashboard({ data, older, onCompare, clearCompare, comparing, onReset }: Props) {
  const { lists } = data;
  const a = useMemo(() => analyze(lists), [lists]);
  const c = useMemo(() => {
    if (!older) return null;
    // Kullanıcı yedekleri ters sırada yüklediyse en son tarihe bakarak düzelt.
    const latest = (p: ParsedExport) =>
      Math.max(0, ...Object.values(p.lists).flat().map((x) => x?.timestamp ?? 0));
    return latest(older) > latest(data) ? compare(lists, older.lists) : compare(older.lists, lists);
  }, [older, lists, data]);

  const main: View[] = [
    {
      id: "notFollowingBack", title: "Geri takip etmeyenler", accounts: a.notFollowingBack, tone: "text-error",
      icon: <UserX className="size-4" />,
      description: "Senin takip ettiğin ama seni takip etmeyen hesaplar.",
    },
    {
      id: "fans", title: "Hayranların", accounts: a.fans, tone: "text-secondary",
      icon: <Heart className="size-4" />,
      description: "Seni takip eden ama senin takip etmediğin hesaplar.",
    },
    {
      id: "mutual", title: "Karşılıklı", accounts: a.mutual, tone: "text-success",
      icon: <UserCheck className="size-4" />,
      description: "Birbirinizi takip ettiğiniz hesaplar.",
    },
    {
      id: "followers", title: "Takipçiler", accounts: lists.followers ?? [], tone: "text-info",
      icon: <Users className="size-4" />,
      description: "Seni takip eden tüm hesaplar.",
    },
    {
      id: "following", title: "Takip edilenler", accounts: lists.following ?? [], tone: "text-primary",
      icon: <UserPlus className="size-4" />,
      description: "Senin takip ettiğin tüm hesaplar.",
    },
  ];

  const extras: View[] = (Object.keys(LIST_LABELS) as ListKey[])
    .filter((k) => k !== "followers" && k !== "following" && lists[k])
    .map((k) => ({
      id: k, title: LIST_LABELS[k], accounts: lists[k]!, tone: "", icon: null,
      description: EXTRA_DESC[k] ?? "",
    }));

  const diff: View[] = c
    ? [
        {
          id: "lostFollowers", title: "Seni takipten çıkanlar", accounts: c.lostFollowers, tone: "text-error",
          icon: <UserMinus className="size-4" />,
          description: "Eski yedekte takipçin olan ama artık olmayan hesaplar (takipten çıkan, hesabını silen ya da seni engelleyen).",
        },
        {
          id: "newFollowers", title: "Yeni takipçiler", accounts: c.newFollowers, tone: "text-success",
          icon: <UserPlus className="size-4" />,
          description: "Eski yedekten sonra seni takip etmeye başlayanlar.",
        },
        {
          id: "unfollowedByYou", title: "Takipten çıktıkların", accounts: c.unfollowedByYou, tone: "text-warning",
          icon: <UserX className="size-4" />,
          description: "Eski yedekte takip ettiğin ama artık etmediğin hesaplar.",
        },
        {
          id: "newFollowing", title: "Yeni takip ettiklerin", accounts: c.newFollowing, tone: "text-info",
          icon: <History className="size-4" />,
          description: "Eski yedekten sonra takip etmeye başladığın hesaplar.",
        },
      ]
    : [];

  const all = [...main, ...extras, ...diff];
  const [activeId, setActiveId] = useState(main[0].id);
  const active = all.find((v) => v.id === activeId) ?? main[0];
  const missing = !lists.followers || !lists.following;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Analiz sonuçları</h1>
          <p className="text-sm opacity-70">
            {data.files.length} dosya okundu · veriler yalnızca bu sekmenin belleğinde, sekmeyi kapatınca silinir.
          </p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onReset}>
          <RotateCcw className="size-4" /> Yeni dosya yükle
        </button>
      </div>

      {missing && (
        <div role="alert" className="alert alert-warning alert-soft">
          <span>
            {!lists.followers && "Takipçi dosyası (followers_1) bulunamadı. "}
            {!lists.following && "Takip edilenler dosyası (following) bulunamadı. "}
            Karşılaştırmalar eksik olabilir; dışa aktarımda “Takipçiler ve takip edilenler” seçili olmalı.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {main.map((v) => (
          <StatCard key={v.id} v={v} active={v.id === active.id} onClick={() => setActiveId(v.id)} />
        ))}
      </div>

      {extras.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold opacity-70">Diğer listeler</h3>
          <div className="flex flex-wrap gap-2">
            {extras.map((v) => (
              <button
                key={v.id}
                onClick={() => setActiveId(v.id)}
                className={`btn btn-sm ${v.id === active.id ? "btn-primary" : "btn-soft"}`}
              >
                {v.title} <span className="badge badge-sm">{v.accounts.length}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card border border-base-300 bg-base-200/40">
        <div className="card-body gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <GitCompareArrows className="size-5" /> Eski bir yedekle karşılaştır
            </h3>
            {older && (
              <button
                className="btn btn-ghost btn-xs"
                onClick={() => {
                  clearCompare();
                  if (diff.some((d) => d.id === activeId)) setActiveId(main[0].id);
                }}
              >
                <X className="size-3.5" /> Kaldır
              </button>
            )}
          </div>
          {c ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {diff.map((v) => (
                <StatCard key={v.id} v={v} active={v.id === active.id} onClick={() => setActiveId(v.id)} />
              ))}
            </div>
          ) : (
            <Dropzone compact busy={comparing} onFiles={onCompare}>
              <p className="text-sm opacity-80">
                Daha önce indirdiğin bir Instagram yedeğini yükle; kim seni takipten çıkmış, kimler yeni gelmiş görelim.
              </p>
            </Dropzone>
          )}
        </div>
      </div>

      <AccountList
        key={active.id}
        title={active.title}
        description={active.description}
        accounts={active.accounts}
        fileSlug={active.id}
      />
    </div>
  );
}

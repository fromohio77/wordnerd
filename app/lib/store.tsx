import { Session } from "@supabase/supabase-js";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { schedule } from "./srs";
import { DEFAULT_PREFS, Prefs } from "./theme";
import { supabase } from "./supabase";

export type Example = { en: string; ko: string | null; source: string; source_ref: string | null; license: string | null };
export type Word = {
  id: string;
  phrase: string;
  meaning: string | null;
  memo: string;
  starred: boolean;
  ease: number;
  interval_days: number;
  reps: number;
  lapses: number;
  due_at: string;
  last_reviewed_at: string | null;
  created_at: string;
  expression_id: number | null;
  expressions: {
    meaning_ko: string | null;
    nuance_ko: string | null;
    source: string;
    source_url: string | null;
    examples: Example[];
  } | null;
};
export type Sentence = { id: string; sentence: string; phrase: string; source: string; url: string | null; license: string | null; created_at: string };
export type Day = { day: string; reviews: number; added: number; focus: number };
export type Rec = {
  expression_id: number;
  phrase: string;
  meaning_ko: string;
  nuance_ko: string | null;
  example: Example | null;
  because: string | null;
};

const WORD_SELECT =
  "id, phrase, meaning, memo, starred, ease, interval_days, reps, lapses, due_at, last_reviewed_at, created_at, expression_id, " +
  "expressions(meaning_ko, nuance_ko, source, source_url, examples(en, ko, source, source_ref, license))";

type Store = {
  session: Session | null;
  ready: boolean;
  words: Word[];
  loading: boolean;
  activity: Day[];
  goal: number;
  recs: Rec[] | null;
  recsLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  addWords: (text: string, memo: string) => Promise<{ added: number; skipped: number; llm: number; none: number }>;
  updateWord: (id: string, patch: Partial<Pick<Word, "phrase" | "meaning" | "memo" | "starred">>) => Promise<void>;
  deleteWord: (id: string) => Promise<Word | undefined>;
  restoreWord: (w: Word) => Promise<void>;
  review: (id: string, grade: 0 | 1 | 2 | 3, mode: "flip" | "quiz") => Promise<void>;
  setGoal: (n: number) => Promise<void>;
  logFocus: (minutes: number) => Promise<void>;
  loadRecs: (refresh?: boolean) => Promise<void>;
  saveRec: (r: Rec) => Promise<void>;
  sentences: Sentence[];
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => Promise<void>;
  setName: (name: string) => Promise<void>;
  deleteAccount: () => Promise<boolean>;
  refillWord: (id: string) => Promise<"catalog" | "llm" | "none" | "error">;
  addSentence: (s: { sentence: string; phrase?: string; source?: string; url?: string | null; license?: string | null }) => Promise<boolean>;
  deleteSentence: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
};

export function meaningOf(w: Word): string {
  return w.meaning || w.expressions?.meaning_ko || "";
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(false);
  const [activity, setActivity] = useState<Day[]>([]);
  const [goal, setGoalState] = useState(10);
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [recsLoading, setRecsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const loadActivity = useCallback(async () => {
    const { data } = await supabase.rpc("my_activity", { days: 35 });
    if (data) setActivity(data as Day[]);
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [w, st, ss] = await Promise.all([
      supabase.from("user_words").select(WORD_SELECT).order("created_at", { ascending: false }),
      supabase.from("settings").select("daily_goal, accent, highlight").maybeSingle(),
      supabase.from("saved_sentences").select("*").order("created_at", { ascending: false }),
    ]);
    if (Array.isArray(ss.data)) setSentences(ss.data as Sentence[]);
    if (w.error) setError("표현을 불러오지 못했어요.");
    else setWords((w.data ?? []) as unknown as Word[]);
    if (st.data?.daily_goal) setGoalState(st.data.daily_goal);
    if (st.data) setPrefsState({ accent: st.data.accent ?? DEFAULT_PREFS.accent, highlight: st.data.highlight ?? DEFAULT_PREFS.highlight });
    await loadActivity();
    setLoading(false);
  }, [loadActivity]);

  useEffect(() => {
    if (session) reload();
    else { setWords([]); setActivity([]); setRecs(null); setPrefsState(DEFAULT_PREFS); }
  }, [session, reload]);

  const addWords: Store["addWords"] = async (text, memo) => {
    const { data, error } = await supabase.functions.invoke("enrich", { body: { text, memo } });
    if (error) throw error;
    await reload();
    const items: { source: string }[] = data?.items ?? [];
    return {
      added: data?.added ?? 0,
      skipped: data?.skipped ?? 0,
      llm: items.filter((i) => i.source === "llm").length,
      none: items.filter((i) => i.source === "none").length,
    };
  };

  const updateWord: Store["updateWord"] = async (id, patch) => {
    setWords((ws) => ws.map((w) => (w.id === id ? { ...w, ...patch } : w)));
    const { error } = await supabase.from("user_words").update(patch).eq("id", id);
    if (error) await reload();
  };

  const deleteWord: Store["deleteWord"] = async (id) => {
    const w = words.find((x) => x.id === id);
    setWords((ws) => ws.filter((x) => x.id !== id));
    const { error } = await supabase.from("user_words").delete().eq("id", id);
    if (error) await reload();
    return w;
  };

  const restoreWord: Store["restoreWord"] = async (w) => {
    const { expressions: _e, ...row } = w;
    await supabase.from("user_words").insert(row);
    await reload();
  };

  const review: Store["review"] = async (id, grade, mode) => {
    const w = words.find((x) => x.id === id);
    if (!w) return;
    const next = schedule(w, grade);
    const patch = { ...next, last_reviewed_at: new Date().toISOString(), starred: grade === 0 ? true : grade >= 2 ? false : w.starred };
    setWords((ws) => ws.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    setActivity((a) => a.map((d, i) => (i === a.length - 1 ? { ...d, reviews: d.reviews + 1 } : d)));
    await Promise.all([
      supabase.from("user_words").update(patch).eq("id", id),
      supabase.from("reviews").insert({ word_id: id, grade, mode }),
    ]);
  };

  const setGoal: Store["setGoal"] = async (n) => {
    const v = Math.max(1, Math.min(200, n));
    setGoalState(v);
    const uid = session?.user.id;
    if (uid) await supabase.from("settings").upsert({ user_id: uid, daily_goal: v, ...prefs });
  };

  const logFocus: Store["logFocus"] = async (minutes) => {
    await supabase.from("focus_sessions").insert({ minutes });
    await loadActivity();
  };

  const loadRecs: Store["loadRecs"] = async (refresh = false) => {
    setRecsLoading(true);
    const { data, error } = await supabase.functions.invoke("recommend", { body: { refresh } });
    setRecs(error ? [] : ((data?.items ?? []) as Rec[]));
    setRecsLoading(false);
  };

  const saveRec: Store["saveRec"] = async (r) => {
    await supabase.from("user_words").insert({ phrase: r.phrase, expression_id: r.expression_id, meaning: null, memo: "추천에서 저장" });
    await supabase.from("rec_events").insert({ expression_id: r.expression_id, action: "saved" });
    await reload();
  };

  const addSentence: Store["addSentence"] = async (x) => {
    const row = { sentence: x.sentence.trim(), phrase: x.phrase?.trim() ?? "", source: x.source?.trim() ?? "",
      url: x.url && /^https:\/\//.test(x.url) ? x.url : null, license: x.license ?? null };
    const { data, error } = await supabase.from("saved_sentences").insert(row).select("*").single();
    if (error || !data) return false;
    setSentences((s) => [data as Sentence, ...s]);
    return true;
  };

  const deleteSentence: Store["deleteSentence"] = async (id) => {
    setSentences((s) => s.filter((x) => x.id !== id));
    await supabase.from("saved_sentences").delete().eq("id", id);
  };

  const setPrefs: Store["setPrefs"] = async (p) => {
    const next = { ...prefs, ...p };
    setPrefsState(next);
    const uid = session?.user.id;
    if (uid) await supabase.from("settings").upsert({ user_id: uid, daily_goal: goal, ...next });
  };

  const setName: Store["setName"] = async (name) => {
    const { data } = await supabase.auth.updateUser({ data: { name: name.trim() } });
    if (data.user) setSession((s) => (s ? { ...s, user: data.user } : s));
  };

  const refillWord: Store["refillWord"] = async (id) => {
    const { data, error } = await supabase.functions.invoke("enrich", { body: { word_id: id } });
    if (error) return "error";
    await reload();
    return (data?.source ?? "none") as "catalog" | "llm" | "none";
  };

  const deleteAccount: Store["deleteAccount"] = async () => {
    const { error } = await supabase.functions.invoke("delete-account", { body: {} });
    if (error) return false;
    await supabase.auth.signOut();
    return true;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = useMemo<Store>(
    () => ({
      session, ready, words, loading, activity, goal, recs, recsLoading, error,
      reload, addWords, updateWord, deleteWord, restoreWord, review, setGoal, logFocus, loadRecs, saveRec, sentences, addSentence, deleteSentence, prefs, setPrefs, setName, deleteAccount, refillWord, signOut,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, ready, words, loading, activity, goal, recs, recsLoading, error, sentences, prefs],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

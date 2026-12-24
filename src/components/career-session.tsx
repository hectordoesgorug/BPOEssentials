"use client";

import { createContext, useContext, useEffect, useState, type ReactNode, type SetStateAction } from "react";
import { emptyCareer, type CareerDraft } from "@/lib/career-documents";

type Session = { draft: CareerDraft; baseline: CareerDraft };
const initial = (letter: boolean): Session => {
  const draft = emptyCareer(letter);
  return { draft, baseline: draft };
};
const draftKey = (draft: CareerDraft) => JSON.stringify({ ...draft, hiddenSections: [...draft.hiddenSections].sort() });
const dirty = ({ draft, baseline }: Session) => draft !== baseline && draftKey(draft) !== draftKey(baseline);
const CareerSessionContext = createContext<ReturnType<typeof useSessions> | null>(null);

function useSessions() {
  const [resume, setResume] = useState(() => initial(false));
  const [letter, setLetter] = useState(() => initial(true));
  return { resume, setResume, letter, setLetter };
}

export function CareerSessionProvider({ children }: { children: ReactNode }) {
  const sessions = useSessions();
  const unsaved = dirty(sessions.resume) || dirty(sessions.letter);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  return <CareerSessionContext value={sessions}>{children}</CareerSessionContext>;
}

export function useCareerSession(letter: boolean) {
  const sessions = useContext(CareerSessionContext);
  if (!sessions) throw Error("Career session provider is missing.");
  const session = letter ? sessions.letter : sessions.resume;
  const setSession = letter ? sessions.setLetter : sessions.setResume;
  function setDraft(update: SetStateAction<CareerDraft>) {
    setSession(previous => ({ ...previous, draft: typeof update === "function" ? update(previous.draft) : update }));
  }
  function establishBaseline(draft: CareerDraft) {
    setSession({ draft, baseline: draft });
  }
  return { draft: session.draft, unsaved: dirty(session), setDraft, establishBaseline };
}

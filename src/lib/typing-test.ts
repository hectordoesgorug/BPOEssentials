export type Difficulty = "Easy" | "Medium" | "Hard";
export type TypingSession = { input: string; attempts: number; correctAttempts: number; errors: number; started: number | null; elapsed: number; finished: boolean };

const passages: Record<Difficulty, string[]> = {
  Easy: [
    "The morning train arrives beside the river. A small team opens the office and checks the lights. Each desk has a clean notebook and a cup of water.",
    "A gardener walks along the path before sunrise. The leaves are wet from the rain. She checks the gate and brings a basket of fresh herbs inside.",
    "The library has a quiet room near the stairs. People return books and find new stories. A helpful clerk puts each book on the right shelf.",
    "Our group plans a short trip to the coast. We pack lunch, fill our bottles, and meet at the station. The sky is clear when the bus leaves.",
    "A friendly caller asks about the delivery date. We check the order and share the next steps. The caller thanks us for the quick update.",
    "The cafe opens at seven every weekday. Workers stop for tea and toast before work. By noon the tables are full of people talking.",
    "A blue folder holds the notes from our meeting. We read the list together and mark each task. Then we put the folder back on the desk.",
    "The new walking path goes past the pond. Ducks swim near the shore while children watch from the bridge. Everyone takes a slow walk home.",
    "The bus stops near the market. A woman carries a bag of oranges. She waves to a neighbor who is buying bread.",
    "Two friends sit outside under a tree. They share a story about a dog that found its way home.",
    "The cook washes the rice and fills a pot. While the water warms, he cuts a tomato into small pieces.",
    "A little boat crosses the bay. The captain checks the map and asks the crew to watch the distant shore.",
    "The class visits a museum on Friday. The guide points to an old clock and explains how it was made.",
    "An orange cat sleeps on the chair. When the door opens, it stretches and follows its owner into the hall.",
    "A shop worker arranges the boxes by size. She checks the labels and leaves a clear space near the entrance.",
    "The family plants seeds in the garden. They water the soil each day and wait for the first green shoots.",
  ],
  Medium: [
    "The support team reviews incoming requests every morning. Each request receives a clear category, an owner, and a short description of the issue.",
    "During the afternoon meeting, the coordinator explains the revised schedule. Everyone checks their availability before agreeing to the next session.",
    "A customer reports that an address is missing from the confirmation email. The agent verifies the order details and sends an updated copy.",
    "The inventory report shows a modest increase in demand. Managers compare the figures with last month's results before adjusting the forecast.",
    "When the internet connection drops, the team follows its recovery checklist. The supervisor records the time and shares a brief status update.",
    "The workshop includes practical examples, small group exercises, and a final review. Participants can submit questions before the session begins.",
    "A new colleague documents the process in plain language. The guide includes examples of common mistakes and explains how to correct them.",
    "The project team compares three proposals for the next quarter. Each proposal includes estimated costs, delivery dates, and a list of risks.",
    "The reception desk receives a package with an incomplete address. The receptionist checks the delivery record and contacts the sender for clarification.",
    "After reviewing the weekly queue, the team moves two appointments to an earlier slot. The revised calendar is shared with everyone involved.",
    "The training guide explains how to verify a request without collecting unnecessary details. New staff practice the steps using fictional examples.",
    "The monthly meeting begins with a review of open questions. Each participant adds one item to the agenda and suggests a practical next step.",
    "A service interruption affects several calls during the morning shift. The team records the symptoms and checks the approved recovery procedure.",
    "The analyst prepares a chart showing weekly response times. Before sharing it, she confirms that the labels and date ranges match the source.",
    "A customer asks whether the replacement can arrive before the weekend. The agent checks the available options and explains the estimated delivery times.",
    "The project coordinator sends a reminder about the review deadline. Attached notes explain which sections need feedback and who owns each change.",
  ],
  Hard: [
    "At 09:45, the analyst reconciled 1,284 records against the revised ledger. A 2.75% discrepancy remained, so the team flagged it for review.",
    "The release checklist requires a signed review, an updated changelog, and a rollback plan. Verify each item before the 16:30 cutoff.",
    "An automated report listed errors in three regions: Singapore, Montréal, and Zürich. The analyst preserved the original labels and timestamps.",
    "The client asked, “Can we revise the SLA from 99.5% to 99.9%?” The team documented the trade-offs in a concise follow-up message.",
    "Version 4.2.1 changed the export format from CSV to JSON. Validate punctuation, quoted values, and UTF-8 characters before comparing results.",
    "The audit found 17 duplicate IDs, 6 missing fields, and 2 inconsistent dates. Each exception received a reference number and a clear owner.",
    "A reviewer compared the Q1/Q2 forecasts (including adjustments of +3.6% and -1.2%). The final estimate retained all supporting assumptions.",
    "Before the 12:00 UTC handoff, confirm the checksum, review the exceptions, and record the outcome. Keep the original evidence unchanged.",
    "The quarterly forecast assumes a 4.25% increase in demand; however, the sensitivity analysis also models a 0.8% decline. Document both assumptions.",
    "At 18:05 UTC, the system reported 32 pending requests across 4 queues. The incident lead verified timestamps before publishing a status summary.",
    "Reconcile the reference IDs (A-104, B-207, and C-319) against the export. Preserve punctuation in the audit trail and flag any mismatched values.",
    "The agreement distinguishes response targets from resolution targets. Review clauses 3.2 and 4.1 before entering the revised figures into the ledger.",
    "A reviewer requested the original CSV alongside the normalized JSON. Both files retain the same identifiers, including accented names such as José and Zoë.",
    "During the 07:15 handoff, the team compared median, p95, and maximum latency. A 12-ms difference required a closer look at the measurement window.",
    "The reconciliation produced 3 outcomes: accepted, deferred, and rejected. Each outcome includes a reason code and an owner for follow-up.",
    "Verify the checksum after copying the archive; if the values differ, preserve both records. The report must explain any change to the original totals.",
  ],
};

export function typingPassage(difficulty: Difficulty, alternate: number) {
  const parts = passages[difficulty], start = ((alternate % parts.length) + parts.length) % parts.length;
  return [...parts.slice(start), ...parts.slice(0, start)].join(" ");
}
export function newTypingSession(): TypingSession {
  return { input: "", attempts: 0, correctAttempts: 0, errors: 0, started: null, elapsed: 0, finished: false };
}
export function tickTyping(session: TypingSession, now: number, duration: number): TypingSession {
  if (session.started === null || session.finished) return session;
  const elapsed = Math.min(duration, Math.max(0, now - session.started));
  return { ...session, elapsed, finished: elapsed >= duration };
}
export function enterTyping(session: TypingSession, value: string, passage: string, now: number, duration: number): TypingSession {
  const current = tickTyping(session, now, duration);
  if (current.finished) return current;
  const old = Array.from(current.input), next = Array.from(value), target = Array.from(passage);
  if (next.length > target.length) return current;
  let prefix = 0, suffix = 0;
  while (prefix < old.length && prefix < next.length && old[prefix] === next[prefix]) prefix++;
  while (suffix < old.length - prefix && suffix < next.length - prefix && old[old.length - suffix - 1] === next[next.length - suffix - 1]) suffix++;
  let correct = 0;
  const inserted = next.length - prefix - suffix;
  for (let i = prefix; i < next.length - suffix; i++) if (next[i] === target[i]) correct++;
  const started = current.started ?? (inserted ? now : null);
  return { input: value, started, attempts: current.attempts + inserted, correctAttempts: current.correctAttempts + correct,
    errors: current.errors + inserted - correct, elapsed: current.elapsed,
    finished: next.length === target.length && target.length > 0 };
}
export function typingScore(session: TypingSession, passage: string) {
  const target = Array.from(passage), input = Array.from(session.input);
  const correct = input.filter((c, i) => c === target[i]).length;
  let offset = 0, words = 0;
  for (const word of passage.match(/\S+|\s+/gu) ?? []) {
    const chars = Array.from(word);
    if (/\S/u.test(word) && offset + chars.length <= input.length && chars.every((c, i) => c === input[offset + i])) words++;
    offset += chars.length;
  }
  const minutes = session.attempts ? Math.max(1, session.elapsed) / 60000 : 0;
  return { correct, incorrect: input.length - correct, words, raw: minutes ? session.attempts / 5 / minutes : 0,
    net: minutes ? correct / 5 / minutes : 0, accuracy: session.attempts ? session.correctAttempts / session.attempts * 100 : 0 };
}

export const interviewGroups: Record<string, readonly string[]> = {
  "General interviews": [
    "How would you introduce yourself for this role?",
    "Which part of this role interests you most?",
    "How do you prioritize competing deadlines?",
    "What would you like to learn in your first month?",
    "How do you respond to constructive feedback?",
    "How do you organize a workday with interruptions?",
    "What questions would you ask before starting an unfamiliar task?",
    "How do you keep your skills current?"
  ],
  "BPO and customer service": [
    "How would you handle a customer who has already contacted support twice?",
    "How do you confirm that you understand a customer's concern?",
    "How would you explain a policy the customer dislikes?",
    "When would you escalate a conversation?",
    "How would you balance speed with accuracy?",
    "How do you document a complex interaction?",
    "How would you reassure a customer while investigating an issue?",
    "What would you do if a customer asked for information you cannot disclose?"
  ],
  "Technical support": [
    "How would you troubleshoot an intermittent connection?",
    "What would you check when an application will not start?",
    "How would you explain a restart to a nontechnical user?",
    "How do you separate an account issue from a device issue?",
    "What details would you collect before escalating a defect?",
    "How would you handle an issue you cannot reproduce?",
    "How do you verify that a fix worked?"
  ],
  "Sales and retention": [
    "How would you discover a customer's needs before recommending a product?",
    "How would you respond to a price objection?",
    "What would you do if a product was not a good fit?",
    "How would you approach a customer considering cancellation?",
    "How do you follow up without pressuring a prospect?",
    "How would you review a missed sales target?",
    "How do you record a sales opportunity accurately?"
  ],
  "Virtual assistance": [
    "How would you manage two clients with conflicting deadlines?",
    "How do you protect information shared by a client?",
    "How would you organize an unfamiliar inbox?",
    "What would you clarify before scheduling across time zones?",
    "How would you report progress on a recurring task?",
    "How do you handle a request outside the agreed scope?",
    "How would you prepare a handover for another assistant?"
  ],
  "Behavioral and situational": [
    "Describe a time you resolved a disagreement.",
    "Tell us about a time you corrected a mistake.",
    "Describe a situation where instructions were unclear.",
    "Tell us about a time you adapted to a new process.",
    "Describe a time you worked under a tight deadline.",
    "Tell us about a time you helped a teammate.",
    "Describe a time you had to deliver unwelcome news.",
    "Tell us about a time you improved a recurring process."
  ],
  "Questions to ask interviewers": [
    "How do you measure success in this position?",
    "What does onboarding look like?",
    "Which tools does the team use daily?",
    "How does the team share feedback?",
    "What challenges should a new hire expect?"
  ]
};
export const starGuide = [
  ["Situation", "Describe the context briefly."],
  ["Task", "State your responsibility and the goal."],
  ["Action", "Explain the steps you personally took."],
  ["Result", "Share the outcome honestly, including what you learned."]
] as const;

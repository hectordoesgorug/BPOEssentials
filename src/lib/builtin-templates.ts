const definitions = [
  {
    "category": "Email",
    "title": "Invoice Request",
    "subject": "Invoice requested · {{reference}}",
    "body": "Hello {{name}},\n\nCould you send the invoice for {{service}} covering {{period}}? Please include the reference {{reference}} so we can match it to our records.\n\nThank you,\n{{sender}}"
  },
  {
    "category": "Email",
    "title": "Invoice Submission",
    "subject": "Invoice {{reference}} for {{period}}",
    "body": "Hello {{name}},\n\nPlease find the invoice for {{service}} covering {{period}}. Let me know if you need any details to review it.\n\nKind regards,\n{{sender}}"
  },
  {
    "category": "Email",
    "title": "Follow-up",
    "subject": "Following up on {{topic}}",
    "body": "Hello {{name}},\n\nI’m checking in about {{topic}}. Could you share an update on {{next_step}} when you have a moment?\n\nThank you,\n{{sender}}"
  },
  {
    "category": "Email",
    "title": "Payment Reminder",
    "subject": "Payment reminder · {{reference}}",
    "body": "Hello {{name}},\n\nI’m following up on payment for invoice {{reference}}, due {{due_date}}. Please let me know if you need a copy or have any questions.\n\nRegards,\n{{sender}}"
  },
  {
    "category": "Email",
    "title": "Request for Information",
    "subject": "Information needed · {{topic}}",
    "body": "Hello {{name}},\n\nCould you provide {{information}} regarding {{topic}}? If anything is unclear, I’m happy to clarify the request.\n\nThank you,\n{{sender}}"
  },
  {
    "category": "Email",
    "title": "Appointment Confirmation",
    "subject": "Appointment confirmation · {{date}}",
    "body": "Hello {{name}},\n\nThis confirms our appointment on {{date}} at {{time}} {{zone}}. Please let me know if you need to reschedule.\n\nRegards,\n{{sender}}"
  },
  {
    "category": "Live chat",
    "title": "Welcome",
    "subject": "",
    "body": "Hello {{name}}, I’m {{agent}}. What would you like help with today? I can review the details with you and explain the next steps."
  },
  {
    "category": "Live chat",
    "title": "Closing",
    "subject": "",
    "body": "Is there anything else I can help you with, {{name}}? Thank you for chatting with us today."
  },
  {
    "category": "Live chat",
    "title": "Senior Escalation",
    "subject": "",
    "body": "I’ll share the details of {{issue}} with our senior support team for review. Your reference is {{reference}}."
  },
  {
    "category": "Live chat",
    "title": "Request for Additional Information",
    "subject": "",
    "body": "To look into {{issue}}, could you share {{information}}? Please leave out sensitive information that isn’t needed."
  },
  {
    "category": "Live chat",
    "title": "Hold Request",
    "subject": "",
    "body": "May I take a moment to check {{topic}}? I’ll return to the chat with an update shortly."
  },
  {
    "category": "Live chat",
    "title": "Reconnection",
    "subject": "",
    "body": "Welcome back, {{name}}. We were discussing {{topic}} before the chat disconnected. Is that still what you need help with?"
  },
  {
    "category": "Live chat",
    "title": "Transfer to Another Department",
    "subject": "",
    "body": "The {{department}} team can help with {{issue}}. I’ll share our conversation context before transferring you."
  },
  {
    "category": "Customer support",
    "title": "Case Update",
    "subject": "",
    "body": "Hello {{name}}, I’m following up on case {{reference}}. We’re reviewing {{issue}} and expect to share another update by {{time}}. Please let us know if any relevant details have changed."
  },
  {
    "category": "Customer support",
    "title": "Escalation — 2–3 business day review",
    "subject": "",
    "body": "Hello {{name}}, case {{reference}} has been referred for further review. The expected review timeframe is 2–3 business days. We’ll share an update when we have more information."
  },
  {
    "category": "Customer support",
    "title": "Complaint Acknowledgment",
    "subject": "",
    "body": "Hello {{name}}, thank you for explaining your concerns about {{issue}}. I’ve recorded the details under {{reference}} for review."
  },
  {
    "category": "Customer support",
    "title": "Apology for Delayed Response",
    "subject": "",
    "body": "Hello {{name}}, I’m sorry for the delay in responding about {{topic}}. I’m reviewing the details and will update you by {{time}}."
  },
  {
    "category": "Customer support",
    "title": "Resolution Confirmation",
    "subject": "",
    "body": "Hello {{name}}, the latest update on {{reference}} is {{resolution}}. Could you confirm whether this addresses the issue you reported?"
  },
  {
    "category": "Customer support",
    "title": "Refund Request Acknowledgment",
    "subject": "",
    "body": "Hello {{name}}, I’ve received your refund request for {{reference}}. It will need review before an outcome can be confirmed."
  },
  {
    "category": "Customer support",
    "title": "Request for Supporting Information",
    "subject": "",
    "body": "Hello {{name}}, could you send {{information}} to help us review {{reference}}? Please omit any unnecessary sensitive details."
  },
  {
    "category": "Call scripts",
    "title": "Opening Greeting",
    "subject": "",
    "body": "Thank you for calling. My name is {{agent}}. How may I help you today?"
  },
  {
    "category": "Call scripts",
    "title": "Customer Verification",
    "subject": "",
    "body": "Before we discuss {{topic}}, may I confirm {{verification_detail}} using the approved verification process?"
  },
  {
    "category": "Call scripts",
    "title": "Place Customer on Hold",
    "subject": "",
    "body": "May I place you on hold while I check {{topic}}? Thank you for your patience."
  },
  {
    "category": "Call scripts",
    "title": "Transfer to Another Department",
    "subject": "",
    "body": "I’ll connect you with {{department}}, who can assist with {{issue}}. I’ll explain the context before transferring."
  },
  {
    "category": "Call scripts",
    "title": "Confirm Next Steps",
    "subject": "",
    "body": "To recap our conversation, I’ll {{action}} by {{date}}. I’ll use the details we discussed to follow up. Is there anything else you’d like me to clarify before we finish?"
  },
  {
    "category": "Call scripts",
    "title": "Closing",
    "subject": "",
    "body": "Thank you for calling. We’ve discussed {{topic}} and the next step is {{next_step}}. Have a good day."
  },
  {
    "category": "General professional communication",
    "title": "Shift Handoff",
    "subject": "",
    "body": "For the next shift, {{task}} is currently {{status}}. Please check with {{contact}} about {{question}} and record any updates for the team."
  },
  {
    "category": "General professional communication",
    "title": "Meeting Minutes",
    "subject": "Meeting notes · {{meeting}}",
    "body": "Meeting: {{meeting}}\nDate: {{date}}\nDecisions: {{decisions}}\nActions and owners: {{actions}}\nNext review: {{next_review}}"
  },
  {
    "category": "General professional communication",
    "title": "Out of Office",
    "subject": "Out of office · {{date}}",
    "body": "Hello,\n\nI’ll be away until {{date}}. For help with {{topic}} during this time, please contact {{contact}}.\n\nThank you,\n{{sender}}"
  },
  {
    "category": "General professional communication",
    "title": "Request Meeting",
    "subject": "Meeting request · {{topic}}",
    "body": "Hello {{name}},\n\nCould we meet to discuss {{topic}}? I’m available {{availability}}. Please let me know what works for you.\n\nRegards,\n{{sender}}"
  },
  {
    "category": "General professional communication",
    "title": "Project Status Update",
    "subject": "Project update · {{project}}",
    "body": "Hello {{name}},\n\nFor {{project}}, we’ve completed {{completed}}. The next step is {{next_step}}, with {{risk}} to keep in view.\n\nRegards,\n{{sender}}"
  },
  {
    "category": "General professional communication",
    "title": "Deadline Extension Request",
    "subject": "Deadline review · {{task}}",
    "body": "Hello {{name}},\n\nCould we review the deadline for {{task}}? Due to {{reason}}, I’d like to propose {{date}}. Please let me know if that works.\n\nThank you,\n{{sender}}"
  },
  {
    "category": "General professional communication",
    "title": "Task Clarification",
    "subject": "Clarification · {{task}}",
    "body": "Hello {{name}},\n\nCould you clarify {{question}} for {{task}}? My current understanding is {{understanding}}.\n\nThank you,\n{{sender}}"
  },
  {
    "category": "General professional communication",
    "title": "Internal Escalation",
    "subject": "Review requested · {{topic}}",
    "body": "Hello {{name}},\n\nI’d appreciate a review of {{topic}}. The current context is {{context}}, and the decision needed is {{decision}}.\n\nRegards,\n{{sender}}"
  }
]

// Retain the original five identifiers for existing links and selections.
const original = ["Follow-up", "Welcome", "Case Update", "Confirm Next Steps", "Shift Handoff"];
const categories = ["Email", "Live chat", "Customer support", "Call scripts", "General professional communication"];
const additions = [
  { category: "Email", title: "Meeting recap", subject: "Recap · {{topic}}", body: "Hello {{name}},\n\nHere is a recap of {{topic}}. Our next action is {{action}} by {{date}}. Please share any corrections.\n\nThank you,\n{{sender}}" },
  { category: "Live chat", title: "Clarify a request", subject: "", body: "To make sure I understand, are you asking about {{topic}}? Could you tell me which part needs attention?" },
  { category: "Customer support", title: "Case closure", subject: "Case {{reference}}", body: "Hello {{name}}, we’ve recorded your confirmation regarding {{reference}}. Please contact us with that reference if you have further questions." },
  { category: "Call scripts", title: "Clarify details", subject: "", body: "Could you walk me through {{step}} once more? I want to make sure I record the details accurately." },
  { category: "General professional communication", title: "Decision summary", subject: "Decision · {{topic}}", body: "Hello {{name}},\n\nWe agreed on {{decision}} for {{topic}}. The next action is {{action}}, owned by {{owner}}.\n\nRegards,\n{{sender}}" }
];
export const builtins = [...definitions, ...additions].map((item, index) => {
  const categoryIndex = categories.indexOf(item.category);
  const id = original[categoryIndex]?.toLowerCase() === item.title.toLowerCase()
    ? String(categoryIndex) : "builtin-" + index;
  return { ...item, id };
});

export const glossaryGroups = ["Contact center operations","Performance metrics","Workforce management","Quality assurance","Sales","Virtual assistance","Freelancing","Technical support"] as const;
const rows: readonly [string,string][] = [
  [glossaryGroups[0],`IVR|Interactive voice response|An automated voice menu that gathers choices or information.
ACD|Automatic call distributor|Routes incoming calls to available agents using configured rules.
Queue||A waiting line of contacts awaiting service.
Omnichannel||An approach that connects interactions across service channels.
Channel||A way customers contact a service team, such as chat or voice.
Disposition||A label recording the outcome of a contact.
Wrap-up||Work completed after an interaction ends.
Hold||A temporary pause while a caller remains connected.
Transfer||Moving a contact to another agent or team.
Warm transfer||Introducing a caller to the receiving agent before connecting them.
Cold transfer||Sending a contact to another destination without an introduction.
Escalation||Referring an issue to a team with greater authority or expertise.
Callback||A return contact arranged for a later time.
Knowledge base||A collection of guidance and answers used to resolve issues.
SOP|Standard operating procedure|A documented process for performing a recurring task.
CRM|Customer relationship management|A system or practice for tracking customer relationships.
Ticket||A record of a request and its progress.
Backlog||Requests that remain open and await work.
Service level||A target for responding within a defined time window.
Disposition code||A structured value used to classify a contact outcome.
Contact reason||The issue or purpose that prompted a customer interaction.
Service channel||A medium through which customers reach a service team.
Queue routing||Rules that direct contacts to a particular group.
Skill-based routing||Assigning contacts using agent skill requirements.`],
  [glossaryGroups[1],`AHT|Average handle time|Average time spent handling a contact, often including wrap-up.
FCR|First contact resolution|The share of issues resolved on the first contact under the team's definition.
CSAT|Customer satisfaction score|A measure derived from customer satisfaction survey responses.
NPS|Net Promoter Score|Percentage of promoters minus percentage of detractors on the standard recommendation question.
SLA|Service level agreement|An agreement specifying service commitments and measurement terms.
KPI|Key performance indicator|A measure used to assess progress toward an objective.
ASA|Average speed of answer|Average waiting time before an answered contact reaches an agent.
Abandonment rate||The proportion of queued contacts that leave before being served.
Conversion rate||The share of eligible opportunities that reach a defined outcome.
AUX|Auxiliary state|A status indicating time spent away from handling contacts.
ACW|After-call work|Time spent completing tasks after a call.
TAT|Turnaround time|Elapsed time between receiving work and completing it.
Response time||Time between a request and the first or next response, as defined.
Resolution time||Elapsed time until an issue is resolved.
Backlog age||How long an unresolved item has been open.
Quality score||A score calculated from an evaluation rubric.
Contact volume||The count of contacts received during a period.
Repeat contact rate||The proportion of contacts related to a prior issue.
Attendance rate||The share of scheduled work time attended under a stated policy.
Throughput||The amount of work completed in a time interval.
Handle time||Time spent handling one contact under the local definition.
Median response time||The middle response time after ordering observed values.
Utilization||The share of available time spent on defined productive activities.`],
  [glossaryGroups[2],`WFM|Workforce management|Planning staffing and schedules to meet expected demand.
Forecast||An estimate of future workload based on available information.
Shrinkage||Paid time unavailable for handling work, such as training or breaks.
Occupancy||The share of available handling time spent working on contacts.
Adherence||How closely an agent follows their scheduled activities.
Conformance||A comparison of actual and scheduled work duration.
Intraday management||Adjusting staffing decisions as demand changes during the day.
Staffing interval||A time segment used for workload and staffing estimates.
Headcount||The number of people assigned to a group.
FTE|Full-time equivalent|A workload measure expressed in full-time positions.
Roster||A list of people and their assigned shifts.
Shift bid||A process for requesting preferred shifts.
Schedule exception||An approved departure from an assigned activity.
Real-time analyst||A worker monitoring demand and staffing during operations.
Coverage||The staffing available for a time period.
Interval forecast||An estimate of contacts for a specific time segment.
Overtime||Work performed beyond normal scheduled hours.
Voluntary time off||An offered opportunity to take time away from scheduled work.
Shrinkage forecast||An estimate of time unavailable for contact handling.
Schedule adherence target||A goal for how closely schedules are followed.
Seasonality||A recurring pattern in demand at particular times.`],
  [glossaryGroups[3],`QA|Quality assurance|Activities that assess and improve consistency of service.
Calibration||Reviewers compare evaluations to align their interpretation of a rubric.
Auto-Fail||A rule that overrides a score when a defined critical condition occurs.
Scorecard||A structured form for evaluating an interaction.
Criterion||An individual requirement assessed in an evaluation.
Weight||The relative contribution of a criterion or category to a score.
N/A|Not applicable|A designation for a criterion that does not apply.
Critical error||A defined mistake that may trigger a special evaluation outcome.
Sampling||Selecting a subset of interactions for review.
Evaluator||A person who assesses work against a rubric.
Coaching||Feedback and practice aimed at improving performance.
Audit trail||A record of changes or actions for later review.
Root cause||An underlying factor contributing to a problem.
Corrective action||A step taken to address an identified issue.
Compliance check||A review against applicable rules or requirements.
Inter-rater agreement||The degree to which reviewers reach similar judgments.
Rubric||A set of criteria and rules for assessing work.
Monitoring||Reviewing interactions to assess service quality.
Coaching plan||A documented set of development goals and actions.`],
  [glossaryGroups[4],`Lead||A potential customer or inquiry that may become an opportunity.
Prospect||A potential buyer who fits relevant qualification criteria.
Pipeline||A view of opportunities grouped by sales stage.
Qualification||Assessing whether an opportunity fits agreed criteria.
Objection||A concern a buyer raises about a proposal.
Upselling||Offering a higher-value version of a product.
Cross-selling||Offering a related product or service.
Retention||Efforts to maintain an existing customer relationship.
Churn||The loss of customers or subscriptions over a period.
Quota||A target assigned for a sales period.
Close rate||The share of opportunities that become sales.
Discovery||A conversation to understand a buyer's needs.
Proposal||A written description of a proposed solution and terms.
Follow-up||A later contact to continue a conversation.
Renewal||Continuation of a contract for another term.
Sales cycle||The sequence of steps from initial interest to a sale.
Referral||An introduction to a potential customer.`],
  [glossaryGroups[5],`Inbox triage||Sorting incoming messages by urgency and next action.
Calendar invite||A meeting request sent through a scheduling system.
Agenda||An outline of topics to cover in a meeting.
Meeting minutes||A record of decisions and discussion from a meeting.
Action item||A task assigned following a discussion.
Time blocking||Reserving calendar periods for specific tasks.
Handover||A transfer of information and responsibility to another worker.
Travel itinerary||A schedule of travel arrangements and activities.
Document version||A particular revision of a shared document.
Mail merge||Combining a template with a data source to produce personalized documents.
Delegate access||Permission to act on another person's calendar or mailbox.
Recurring task||A task scheduled to repeat.
Contact directory||An organized list of contact details.
Meeting buffer||Time reserved between scheduled meetings.
Availability window||A period when someone can accept an appointment.`],
  [glossaryGroups[6],`Scope creep||Uncontrolled expansion of work beyond the agreed scope.
Scope of work||A description of agreed deliverables and responsibilities.
Deliverable||An item or outcome a client expects to receive.
Milestone||A significant checkpoint in a project.
Retainer||An arrangement reserving services for a recurring payment.
Hourly rate||The amount charged for an hour of work.
Fixed fee||An agreed price for a defined deliverable.
Invoice||A request for payment for goods or services.
Payment terms||Conditions specifying when and how payment is due.
Revision round||An agreed cycle of feedback and changes.
Portfolio||A collection of work samples used to demonstrate skills.
Estimate||A forecast of effort or cost for proposed work.
Availability||The time a freelancer can commit to work.
Contract||An agreement describing the parties' obligations.
Change request||A proposal to modify an agreed deliverable or scope.`],
  [glossaryGroups[7],`DNS|Domain Name System|Resolves domain names to records such as IP addresses.
VPN|Virtual private network|A protected connection to a network through a tunnel.
IP|Internet Protocol|A protocol for addressing and routing packets.
DHCP|Dynamic Host Configuration Protocol|Assigns network configuration to clients.
MFA|Multifactor authentication|Requires evidence from more than one authentication factor.
SSO|Single sign-on|Lets a user access multiple services through one sign-in system.
TCP|Transmission Control Protocol|Provides an ordered, reliable byte stream.
HTTPS|Hypertext Transfer Protocol Secure|HTTP communication protected by TLS.
TLS|Transport Layer Security|Protects data in transit between endpoints.
Latency||Delay before data travels or a response arrives.
Packet loss||Packets failing to reach their destination.
Cache||Stored data reused to avoid repeated retrieval.
Patch||An update addressing a defect or vulnerability.
Rollback||Returning software to an earlier state.
Reproduction steps||Instructions that allow a defect to be observed again.
Firewall||A control that filters network traffic.
Endpoint||A device or service participating in a network connection.
Driver||Software that allows an operating system to communicate with hardware.
Subnet||A subdivision of an IP network.
Proxy||An intermediary that forwards network requests.`]
];
export const glossary = rows.flatMap(([category,text])=>text.split("\n").map(line=>{
  const [term,expansion,definition] = line.split("|");
  return {id:term.toLowerCase().replace(/[^a-z0-9]+/g,"-"),title:term,expansion,description:definition,category};
}));

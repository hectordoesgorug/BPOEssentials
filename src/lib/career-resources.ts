export const verifiedOn = "2026-12-23";
export const boardGroups = ["General employment", "Philippine employment", "Remote employment", "Virtual assistance and freelance"] as const;
export const softwareGroups = ["CRM", "Help desk and ticketing", "Communication and collaboration", "Project and task management", "Time tracking", "Office productivity", "Scheduling", "Design and content creation", "Password management", "Remote desktop and technical support"] as const;
export const courseGroups = ["Customer Service", "Communication", "Sales & Marketing", "Office Productivity", "Virtual Assistance", "IT & Technical Support", "Data & Analytics", "AI & Automation", "Professional Development"] as const;
export const readingGroups = ["Customer experience", "Communication", "Sales and negotiation", "Psychology", "Productivity", "Leadership", "Career development", "Technology"] as const;
export type Resource = { id:string; title:string; category:string; description:string; url:string; verifiedOn:string; detail?:string; author?:string; sourceNote?:string };
export function safeResourceUrl(value:string) {
  try { const url=new URL(value);return url.protocol==="https:" && !!url.hostname && !url.username && !url.password; }
  catch { return false; }
}
function resources(rows: readonly (readonly [string,string,string,string,string?,string?])[]): Resource[] {
  return rows.map(([title,category,description,url,detail,author])=>({
    id:title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),
    title,category,description,url,detail,author,verifiedOn
  }));
}
export const boards = resources([
  ["LinkedIn","General employment","Professional networking and job searches by role and location.","https://www.linkedin.com/jobs/","Multiple countries · Professional roles"],
  ["Indeed","General employment","Search vacancies across employers and locations.","https://www.indeed.com/","Multiple countries · General employment"],
  ["Glassdoor","General employment","Explore vacancies alongside employer reviews and salary information.","https://www.glassdoor.com/Job/","Multiple countries · General employment"],
  ["Monster","General employment","Search advertised jobs and career resources.","https://www.monster.com/","United States · General employment"],
  ["ZipRecruiter","General employment","Find advertised roles across industries.","https://www.ziprecruiter.com/","United States · General employment"],
  ["CareerBuilder","General employment","Browse job postings and career information.","https://www.careerbuilder.com/","United States · General employment"],
  ["Simply Hired","General employment","Search aggregated vacancies by keyword and location.","https://www.simplyhired.com/","United States · General employment"],
  ["Careerjet","General employment","Search jobs across country-specific sites.","https://www.careerjet.com/","Multiple countries · General employment"],
  ["Jobstreet Philippines","Philippine employment","Browse Philippine vacancies and employer information.","https://ph.jobstreet.com/","Philippines · Local employment"],
  ["GrabJobs","Philippine employment","Browse Philippine vacancies, including virtual assistant roles.","https://grabjobs.co/philippines","Philippines · Local and remote roles"],
  ["BossJob","Philippine employment","Search Philippine job openings and contact employers.","https://bossjob.ph/en-us","Philippines · Local employment"],
  ["OnlineJobs.ph","Philippine employment","Explore remote roles for Filipino workers.","https://www.onlinejobs.ph/","Philippines · Remote and virtual assistance"],
  ["Kalibrr","Philippine employment","Explore employer vacancies on the recruitment platform.","https://www.kalibrr.com/home","Philippines · Employment"],
  ["We Work Remotely","Remote employment","Browse remote roles by discipline and employment type.","https://weworkremotely.com/","International · Remote roles"],
  ["Remote OK","Remote employment","Find remote vacancies across technical and business roles.","https://remoteok.com/","International · Remote roles"],
  ["Working Nomads","Remote employment","Browse remote opportunities by professional category.","https://www.workingnomads.com/jobs","International · Remote roles"],
  ["Remotive","Remote employment","Explore remote vacancies across job categories.","https://remotive.com/remote-jobs","International · Remote roles"],
  ["Remote.co","Remote employment","Browse remote and flexible job opportunities.","https://remote.co/remote-jobs","International · Remote roles"],
  ["FlexJobs","Remote employment","Search flexible and remote work opportunities.","https://www.flexjobs.com/","International · Subscription may be required"],
  ["Upwork","Virtual assistance and freelance","Find contract projects across administrative and creative services.","https://www.upwork.com/","International · Freelance projects"],
  ["Fiverr","Virtual assistance and freelance","Offer or browse packaged freelance services.","https://www.fiverr.com/","International · Freelance services"],
  ["Freelancer.com","Virtual assistance and freelance","Browse projects and bid for freelance work.","https://www.freelancer.com/","International · Freelance projects"],
  ["PeoplePerHour","Virtual assistance and freelance","Explore freelance projects and packaged services.","https://www.peopleperhour.com/","International · Freelance projects"]
]);
export const software = resources([
  ["ArtCraft","Design and content creation","Create images and video with ArtCraft Studio.","https://getartcraft.com/","Open-source tools · Hosted generation may use paid credits or external services."],
  ["Proton Mail","Communication and collaboration","Manage email with encrypted mail features.","https://proton.me/mail","Free base plan and paid plans · Custom domains require a paid plan."],
  ["Inkicity","Design and content creation","Edit layered images in a browser.","https://inkicity.com/","Free · Browser-based editor; check current availability for advanced features."],
  ["WhatsApp","Communication and collaboration","Exchange messages and calls with contacts.","https://www.whatsapp.com/","Free personal messaging and calls · Data charges may apply; business services vary."],
  ["Viber","Communication and collaboration","Send messages and make app-to-app calls.","https://www.viber.com/","Free base messaging and calls · Viber Out calls to phone numbers cost extra."],
  ["Discord","Communication and collaboration","Coordinate text and voice conversations in servers.","https://discord.com/","Free base service · Nitro adds paid features."],
  ["Iriun","Remote desktop and technical support","Use a phone as a computer webcam.","https://iriun.com/","Free basic version and paid options · Requires mobile and desktop software."],
  ["HubSpot CRM","CRM","Track contacts and sales activity.","https://www.hubspot.com/pricing/crm","Free tools and paid plans · Advanced features cost extra"],
  ["Salesforce","CRM","Manage sales pipelines and customer records.","https://www.salesforce.com/sales/pricing/","Paid plans · Pricing depends on edition"],
  ["Zendesk","Help desk and ticketing","Organize support tickets across channels.","https://www.zendesk.com/pricing/","Paid plans / trial · Trial availability varies"],
  ["Freshdesk","Help desk and ticketing","Manage incoming customer support tickets.","https://www.freshworks.com/freshdesk/pricing/","Paid plans / trial · Check current agent limits"],
  ["GLPI","Help desk and ticketing","Track IT assets and support requests.","https://www.glpi-project.org/en/","Open source · Hosting and administration required"],
  ["Slack","Communication and collaboration","Coordinate conversations in channels.","https://slack.com/pricing","Free and paid plans · Free history is limited"],
  ["Microsoft Teams","Communication and collaboration","Hold meetings and collaborate in team channels.","https://www.microsoft.com/en-us/microsoft-teams/compare-microsoft-teams-options","Free and paid options · Business features vary"],
  ["Zoom","Communication and collaboration","Host video meetings and calls.","https://zoom.us/pricing","Free and paid plans · Meeting limits apply"],
  ["Jitsi Meet","Communication and collaboration","Run browser-based video meetings.","https://jitsi.org/","Open source · Self-hosting requires administration"],
  ["Notion","Project and task management","Organize documents and project databases.","https://www.notion.com/pricing","Free and paid plans · Team features vary"],
  ["Trello","Project and task management","Arrange tasks on visual boards.","https://trello.com/pricing","Free and paid plans · Automation limits apply"],
  ["Asana","Project and task management","Coordinate tasks and project milestones.","https://asana.com/pricing","Free and paid plans · Advanced reporting costs extra"],
  ["OpenProject","Project and task management","Plan projects and track work packages.","https://www.openproject.org/","Open source and paid options · Self-hosting needs maintenance"],
  ["Clockify","Time tracking","Record time against projects.","https://clockify.me/pricing","Free and paid plans · Advanced controls cost extra"],
  ["Toggl Track","Time tracking","Track time and review work reports.","https://toggl.com/pricing","Free and paid plans · Advanced reporting costs extra"],
  ["LibreOffice","Office productivity","Edit documents, spreadsheets and presentations locally.","https://www.libreoffice.org/","Open source · Desktop installation"],
  ["ONLYOFFICE","Office productivity","Edit office documents with collaboration options.","https://www.onlyoffice.com/","Free and paid editions · Features depend on edition"],
  ["Cal.com","Scheduling","Share availability and arrange appointments.","https://cal.com/","Free and paid options · Team features vary"],
  ["Canva","Design and content creation","Create graphics and presentations from templates.","https://www.canva.com/pricing/","Free and paid plans · Some assets require payment"],
  ["GIMP","Design and content creation","Edit raster images on a desktop.","https://www.gimp.org/","Open source · Desktop installation"],
  ["OBS Studio","Design and content creation","Record and stream video scenes.","https://obsproject.com/","Open source · Requires local setup"],
  ["Bitwarden","Password management","Store and share credentials in a vault.","https://bitwarden.com/pricing/","Free and paid plans · Organization features vary"],
  ["KeePassXC","Password management","Manage an encrypted local password database.","https://keepassxc.org/","Open source · Sync requires separate arrangements"],
  ["RustDesk","Remote desktop and technical support","Connect to remote desktops for support.","https://rustdesk.com/","Open source and paid options · Self-hosting requires setup"],
  ["TeamViewer","Remote desktop and technical support","Provide remote access and support sessions.","https://www.teamviewer.com/en/pricing/","Paid for commercial use · Licensing depends on use"],
  ["AnyDesk","Remote desktop and technical support","Connect to remote devices for assistance.","https://anydesk.com/en/pricing","Paid for professional use · Check licensing terms"]
]);
export type Course = Resource & { learning:"Free"|"Subscription"|"Free trial"|"Varies"|"Unavailable"; certificate:"Free certificate"|"Paid certificate"|"Subscription-required certification"|"No certificate"|"Certificate conditions vary"|"Unavailable"; restrictions:string; duration?:string; difficulty?:string; kind?:"Individual course"|"Course catalog"|"Skills assessment" };
const courseRows = [
  ["Social Media Marketing","Sales & Marketing","Plan social channels and measure engagement.","https://academy.hubspot.com/courses/social-media","HubSpot Academy","Free certificate","Account required."],
  ["Content Marketing","Sales & Marketing","Develop a content strategy around audience needs.","https://academy.hubspot.com/courses/content-marketing","HubSpot Academy","Free certificate","Account required."],
  ["Email Marketing","Sales & Marketing","Explore email planning, segmentation and measurement.","https://academy.hubspot.com/courses/email-marketing-certification-en","HubSpot Academy","Free certificate","Account required."],
  ["Frictionless Sales","Sales & Marketing","Identify obstacles in a sales process and team workflow.","https://academy.hubspot.com/courses/frictionless-sales","HubSpot Academy","Free certificate","Account required."],
  ["Sales Enablement","Sales & Marketing","Explore how sales and marketing teams support buyers.","https://academy.hubspot.com/courses/sales-enablement","HubSpot Academy","Free certificate","Account required."],
  ["Digital Advertising","Sales & Marketing","Study planning and measuring digital advertising.","https://academy.hubspot.com/courses/digital-advertising","HubSpot Academy","Free certificate","Account required."],
  ["AEO Fundamentals","Sales & Marketing","Introduce answer engine optimization concepts.","https://academy.hubspot.com/courses/aeo-fundamentals-certification-en","HubSpot Academy","Free certificate","Account required."],
  ["Describe cloud service types","IT & Technical Support","Compare infrastructure, platform and software services.","https://learn.microsoft.com/en-us/training/modules/describe-cloud-service-types/","Microsoft Learn","No certificate","Module completion does not confer an Azure certification."],
  ["Describe Azure networking services","IT & Technical Support","Review virtual networks and connectivity options.","https://learn.microsoft.com/en-us/training/modules/describe-azure-networking-services/","Microsoft Learn","No certificate","Module completion does not confer an Azure certification."],
  ["Introduction to GitHub","IT & Technical Support","Explore repositories and collaborative workflows.","https://learn.microsoft.com/en-us/training/modules/introduction-to-github/","Microsoft Learn","No certificate","Module completion does not confer a professional certification."],
  ["Get data in Power BI","Data & Analytics","Connect to data sources for reporting.","https://learn.microsoft.com/en-us/training/modules/get-data/","Microsoft Learn","No certificate","Module completion does not confer a Power BI certification."],
  ["Clean, transform, and load data in Power BI","Data & Analytics","Prepare data with transformation steps.","https://learn.microsoft.com/en-us/training/modules/clean-data-power-bi/","Microsoft Learn","No certificate","Module completion does not confer a Power BI certification."],
  ["Configure a semantic model","Data & Analytics","Organize relationships and model data for reporting.","https://learn.microsoft.com/en-us/training/modules/configure-semantic-model-power-bi/","Microsoft Learn","No certificate","Module completion does not confer a Power BI certification."],
  ["Plan and prepare to develop AI solutions on Azure","AI & Automation","Review planning considerations for Azure AI solutions.","https://learn.microsoft.com/en-us/training/modules/prepare-azure-ai-development/","Microsoft Learn","No certificate","Hands-on exercises may require an Azure subscription."],
  ["Inbound Marketing","Sales & Marketing","Study how content supports inbound marketing.","https://academy.hubspot.com/courses/inbound-marketing","HubSpot Academy","Free certificate","Account required."],
  ["Inbound Sales","Sales & Marketing","Practice a consultative approach to sales conversations.","https://academy.hubspot.com/courses/inbound-sales","HubSpot Academy","Free certificate","Account required."],
  ["Customer Support Training","Customer Service","Explore support interactions and service performance.","https://academy.hubspot.com/courses/delivering-exceptional-customer-support","HubSpot Academy","Certificate conditions vary","Free course; check completion and certificate availability."],
  ["Describe cloud computing","IT & Technical Support","Compare cloud deployment and responsibility models.","https://learn.microsoft.com/en-us/training/modules/describe-cloud-compute/","Microsoft Learn","No certificate","Module completion does not confer an Azure certification."],
  ["Describe Azure compute services","IT & Technical Support","Compare Azure hosting and compute options.","https://learn.microsoft.com/en-us/training/modules/describe-azure-compute-networking-services/","Microsoft Learn","No certificate","Module completion does not confer an Azure certification."],
  ["Effective communication in the workplace","Communication","Explore listening, questioning and communication in work settings.","https://www.open.edu/openlearn/money-business/effective-communication-the-workplace","OpenLearn","Certificate conditions vary","OpenLearn offers a statement of participation; badges are not accredited qualifications."],
  ["Networking Basics","IT & Technical Support","Introduce networking devices, protocols and connectivity.","https://www.netacad.com/courses/networking-basics","Cisco Networking Academy","Certificate conditions vary","Check badge and completion requirements with Cisco."]
] as const;
export const courses:Course[] = courseRows.map(([title,category,description,url,author,certificate,restrictions])=>({
  ...resources([[title,category,description,url,undefined,author]])[0], learning:"Free",certificate,restrictions
}));
courses.push(
  {...resources([["Google IT Support Professional Certificate","IT & Technical Support","Study troubleshooting and foundational IT support.","https://www.coursera.org/professional-certificates/google-it-support",undefined,"Google / Coursera"]])[0],
    learning:"Subscription",certificate:"Subscription-required certification",restrictions:"Coursera subscription pricing and availability vary by region. A trial may be offered."},
  {...resources([["Google Data Analytics Professional Certificate","Data & Analytics","Practice the stages of an analytics project.","https://www.coursera.org/professional-certificates/google-data-analytics",undefined,"Google / Coursera"]])[0],
    learning:"Subscription",certificate:"Subscription-required certification",restrictions:"Coursera subscription pricing and availability vary by region. A trial may be offered."},
  {...resources([["CS50's Introduction to Computer Science","IT & Technical Support","Explore programming and computational problem solving.","https://www.edx.org/learn/computer-science/harvard-university-cs50-s-introduction-to-computer-science",undefined,"HarvardX / edX"]])[0],
    learning:"Free",certificate:"Paid certificate",restrictions:"Audit access and verified certificate options have different conditions. Check current course dates and fees."}
);
const publishedDetails:Record<string,{duration?:string;difficulty?:string}> = {
  "Frictionless Sales":{duration:"1 hr 46 min"},
  "Describe Azure compute services":{difficulty:"Beginner"},
  "Plan and prepare to develop AI solutions on Azure":{difficulty:"Intermediate"}
};
for(const course of courses)Object.assign(course,publishedDetails[course.title]);
const providers:readonly [string,string,string,string,Course["learning"],Course["certificate"],NonNullable<Course["kind"]>,string][] = [
  ["freeCodeCamp","IT & Technical Support","Browse programming and web development learning paths.","https://www.freecodecamp.org/learn","Free","Certificate conditions vary","Course catalog","Requirements depend on the certification."],
  ["LinkedIn Learning","Professional Development","Browse professional skills courses.","https://www.linkedin.com/learning/","Subscription","Certificate conditions vary","Course catalog","Subscription or eligible institutional access may be needed. Trials can renew automatically."],
  ["Coursera","Professional Development","Browse courses and professional programs from multiple providers.","https://www.coursera.org/","Varies","Certificate conditions vary","Course catalog","Costs and certificate terms depend on the program and region."],
  ["TestDome","Professional Development","Explore skills assessments used in hiring.","https://www.testdome.com/","Varies","Certificate conditions vary","Skills assessment","Employer assessments and practice materials have different access terms."],
  ["Resume.io Courses","Professional Development","Explore the supplied career courses link.","https://resume.io/app/courses","Unavailable","Unavailable","Course catalog","The supplied page could not be independently checked. Course availability and terms are unknown."],
  ["AI Hero","AI & Automation","Explore AI coding training and workshops.","https://www.aihero.dev/courses","Varies","Certificate conditions vary","Course catalog","The featured crash course is sold separately; terms vary by offering."]
];
for(const [title,category,description,url,learning,certificate,kind,restrictions] of providers){
  courses.push({...resources([[title,category,description,url]])[0],learning,certificate,kind,restrictions,
    sourceNote:title==="Resume.io Courses"?"Supplied link · Page unverified":undefined});
}
for(const course of courses)course.kind??="Individual course";
for(const board of boards){
  if(["BossJob","OnlineJobs.ph","Kalibrr"].includes(board.title))
    board.sourceNote="Supplied link · Provider information checked; this exact page could not be verified.";
}
export const articles = resources([
  ["What is SSL?","Technology","Review the role of encrypted connections on the web.","https://www.cloudflare.com/learning/ssl/what-is-ssl/",undefined,"Cloudflare"],
  ["Recognition and Recall","Customer experience","Consider how interface cues reduce memory demands.","https://www.nngroup.com/articles/recognition-and-recall/",undefined,"Nielsen Norman Group"],
  ["Mental Models","Customer experience","Explore how users' expectations influence interactions.","https://www.nngroup.com/articles/mental-models/",undefined,"Nielsen Norman Group"],
  ["Project Management","Productivity","Review the stages and responsibilities of project work.","https://asana.com/resources/project-management",undefined,"Asana"],
  ["Active Listening at Work","Communication","Practice listening techniques during professional conversations.","https://asana.com/resources/active-listening",undefined,"Asana"],
  ["Communication Plan","Communication","Outline how to coordinate project updates with stakeholders.","https://asana.com/resources/communication-plan",undefined,"Asana"],
  ["Make Reading a Habit","Productivity","Consider cues that make reading easier to repeat.","https://www.penguinrandomhouse.com/articles/james-clear-make-reading-a-habit/",undefined,"James Clear / Penguin Random House"],
  ["Linear Regression","Technology","Introduce a basic method for predicting numeric values.","https://developers.google.com/machine-learning/crash-course/linear-regression",undefined,"Google"],
  ["Active Listening","Communication","Practice checking understanding through attentive listening.","https://www.mindtools.com/az4wxv7/active-listening/",undefined,"Mindtools"],
  ["The Art of Listening","Communication","Consider habits that help conversations feel more attentive.","https://www.mindtools.com/aadj4cv/the-art-of-listening/",undefined,"Mindtools"],
  ["Time Blocking","Productivity","Explore reserving calendar blocks for planned work.","https://asana.com/resources/what-is-time-blocking",undefined,"Asana"],
  ["What is DNS?","Technology","Learn how domain names are resolved across network services.","https://www.cloudflare.com/learning/dns/what-is-dns/",undefined,"Cloudflare"],
  ["Introduction to machine learning","Technology","Review basic machine learning concepts and applications.","https://developers.google.com/machine-learning/intro-to-ml",undefined,"Google"],
  ["Ten usability heuristics","Customer experience","Use a set of principles to review interface usability.","https://www.nngroup.com/articles/ten-usability-heuristics/",undefined,"Nielsen Norman Group"]
]);
export const books = resources([
  ["Atomic Habits","Productivity","Explore how small repeated actions shape habits.","https://www.penguinrandomhouse.com/books/543993/atomic-habits-by-james-clear/9780735211292/",undefined,"James Clear"],
  ["Essentialism","Productivity","Consider how to choose and protect important priorities.","https://www.penguinrandomhouse.com/books/228364/essentialism-by-greg-mckeown/",undefined,"Greg McKeown"],
  ["Effortless","Productivity","Explore ways to reduce unnecessary effort in recurring work.","https://www.penguinrandomhouse.com/books/612206/effortless-by-greg-mckeown/",undefined,"Greg McKeown"],
  ["Thinking in Bets","Psychology","Examine decision-making under uncertainty.","https://www.penguinrandomhouse.com/books/552885/thinking-in-bets-by-annie-duke/9780735216358/",undefined,"Annie Duke"],
  ["Difficult Conversations","Communication","Explore approaches to discussing sensitive disagreements.","https://www.penguinrandomhouse.com/books/722989/difficult-conversations-by-douglas-stone-bruce-patton-and-sheila-heen-foreword-by-roger-fisher/",undefined,"Douglas Stone, Bruce Patton and Sheila Heen"],
  ["Fierce Conversations","Leadership","Consider how direct conversations can support team relationships.","https://www.penguinrandomhouse.com/books/289515/fierce-conversations-revised-and-updated-by-susan-scott/9780425193372/",undefined,"Susan Scott"],
  ["The Four Conversations","Leadership","Explore a framework for conversations at work.","https://www.penguinrandomhouse.com/books/574931/the-four-conversations-by-jeffrey-ford-and-laurie-ford/",undefined,"Jeffery Ford and Laurie Ford"],
  ["You Can Negotiate Anything","Sales and negotiation","Review approaches to preparing for negotiations.","https://www.penguinrandomhouse.com/books/462901/you-can-negotiate-anything-by-herb-cohen/9780806541228/",undefined,"Herb Cohen"],
  ["Public Speaking for Success","Communication","Study preparation and delivery for public speaking.","https://www.penguinrandomhouse.com/books/297066/public-speaking-for-success-by-dale-carnegie/",undefined,"Dale Carnegie"],
  ["The Art of People","Communication","Explore interpersonal skills in professional settings.","https://www.penguinrandomhouse.com/books/246146/the-art-of-people-by-dave-kerpen/9780553419412/",undefined,"Dave Kerpen"],
  ["How to Disagree Better","Communication","Consider how to discuss differing viewpoints constructively.","https://www.penguinrandomhouse.com/books/774525/how-to-disagree-better-by-julia-minson/",undefined,"Julia Minson"],
  ["Deep Work","Productivity","Explore practices for protecting time for demanding work.","https://www.hachette.co.uk/titles/cal-newport/deep-work/9780349411903/",undefined,"Cal Newport"],
  ["Thinking, Fast and Slow","Psychology","Examine the different ways people make judgments.","https://academic.macmillan.com/academictrade/9780374533557/thinkingfastandslow/",undefined,"Daniel Kahneman"],
  ["The Design of Everyday Things","Customer experience","Consider how design choices influence ease of use.","https://mitpress.mit.edu/9780262525671/the-design-of-everyday-things/",undefined,"Don Norman"],
  ["The Effortless Experience","Customer experience","Explore reducing customer effort during service interactions.","https://www.penguinrandomhouse.com/books/312730/the-effortless-experience-by-matthew-dixon/",undefined,"Matthew Dixon, Nick Toman and Rick DeLisi"]
]);

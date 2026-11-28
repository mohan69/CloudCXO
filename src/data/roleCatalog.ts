import {
  BriefcaseBusiness, ChartNoAxesCombined, CircleDollarSign, ClipboardCheck,
  Code2, Database, Layers3, ListChecks, Network, Rocket, Settings2,
  Shield, Target, Users, Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type RoleCategory = "executives" | "aiDelivery" | "adoption";

interface Role {
  title: string;
  focus: string;
  icon: LucideIcon;
  summary: string;
  deliverable: string;
  proof: string;
  directoryCode?: string;
}

export const roleCategories: { id: RoleCategory; label: string; description: string }[] = [
  {
    id: "executives",
    label: "Fractional CXOs",
    description: "Bring in an executive to own a business mandate, make decisions, and report progress to leadership.",
  },
  {
    id: "aiDelivery",
    label: "AI delivery specialists",
    description: "Choose hands-on expertise to design, build, deploy, or operate an AI system.",
  },
  {
    id: "adoption",
    label: "Governance & adoption",
    description: "Put controls, workflow automation, and user adoption in place alongside the build.",
  },
];

export const roleCatalog: Record<RoleCategory, readonly Role[]> = {
  executives: [
    {
      title: "Fractional CAIO", focus: "AI strategy & value", icon: Target,
      summary: "A Chief AI Officer owns the AI portfolio, sets investment and governance priorities, and agrees how business units will measure value.",
      deliverable: "A ranked AI portfolio, decision rights, investment criteria, and a 90-day delivery plan.",
      proof: "An AI portfolio they led and how they measured adoption, results, and risk.",
    },
    {
      title: "Fractional CFO", focus: "Finance & capital", icon: CircleDollarSign, directoryCode: "CFO",
      summary: "Own financial planning, cash visibility, margin performance, and investment discipline.",
      deliverable: "A cash-flow forecast, management reporting cadence, and an agreed financial plan.",
      proof: "A forecasting or margin improvement initiative they owned, with a baseline and results.",
    },
    {
      title: "Fractional CTO", focus: "Product & engineering", icon: Code2, directoryCode: "CTO",
      summary: "Own the technology and engineering direction behind the product, including architecture and how the team delivers.",
      deliverable: "An engineering roadmap, architecture decisions, and clear delivery ownership.",
      proof: "A product or platform they shipped and the trade-offs they made on reliability, speed, and cost.",
    },
    {
      title: "Fractional CIO", focus: "Enterprise IT & transformation", icon: BriefcaseBusiness, directoryCode: "CIO",
      summary: "Own enterprise systems, technology investment, and modernization across internal teams and vendors.",
      deliverable: "A technology portfolio review, sequenced transformation roadmap, and investment plan.",
      proof: "A systems modernization they led across business functions, with adoption or service outcomes.",
    },
    {
      title: "Fractional CDO", focus: "Data & analytics", icon: Database, directoryCode: "CDO",
      summary: "A Chief Data Officer owns data quality, stewardship, and the priorities for analytics and AI-ready data.",
      deliverable: "A data ownership model, quality measures, and a prioritized data roadmap.",
      proof: "A data program that improved quality or made critical business data usable across teams.",
    },
    {
      title: "Fractional CISO", focus: "Cybersecurity & assurance", icon: Shield,
      summary: "Own the security program, communicate material risks to leadership, and set security expectations for technology and AI deployments.",
      deliverable: "A security risk register, prioritized control roadmap, and executive reporting cadence.",
      proof: "A security governance program they owned and how they tracked remediation and control effectiveness.",
    },
    {
      title: "Fractional COO", focus: "Operations & delivery", icon: Settings2, directoryCode: "COO",
      summary: "Own operating performance, capacity, and cross-functional execution when growth or change strains existing processes.",
      deliverable: "A prioritized operating plan and review cadence for delivery, quality, and capacity.",
      proof: "A measurable improvement in throughput, delivery reliability, quality, or cost.",
    },
    {
      title: "Fractional CPO", focus: "Product strategy", icon: Layers3,
      summary: "A Chief Product Officer owns the product direction and decides what to build based on customer needs and commercial outcomes.",
      deliverable: "A product strategy, prioritized roadmap, outcome measures, and discovery cadence.",
      proof: "A product portfolio they prioritized and the customer or commercial results that followed.",
    },
    {
      title: "Fractional CMO", focus: "Marketing & demand", icon: ChartNoAxesCombined, directoryCode: "CMO",
      summary: "Own positioning, market segmentation, and marketing programs that support commercial goals.",
      deliverable: "A go-to-market plan, channel priorities, and measures for demand generation.",
      proof: "A demand or positioning program with evidence of its contribution to qualified pipeline.",
    },
    {
      title: "Fractional CRO", focus: "Revenue & sales execution", icon: ChartNoAxesCombined,
      summary: "A Chief Revenue Officer owns revenue execution across sales, account growth, and commercial operations.",
      deliverable: "A revenue plan, forecast and pipeline reviews, and clearer sales handoffs.",
      proof: "A change they led that improved forecast accuracy, win rate, retention, or sales productivity.",
    },
    {
      title: "Fractional CHRO", focus: "Workforce & organization", icon: Users,
      summary: "Own workforce planning, leadership development, and the organization changes needed as work evolves.",
      deliverable: "A workforce plan, priority skills map, and leadership or change roadmap.",
      proof: "A workforce transition or skills program they led and how they measured its impact.",
    },
  ],
  aiDelivery: [
    {
      title: "Forward Deployed Engineer (FDE)", focus: "Customer-embedded AI deployment", icon: Rocket,
      summary: "Embed with a customer team to define a workflow, build and integrate the solution, and carry it through rollout and handover.",
      deliverable: "A production pilot, integrated workflows, acceptance checks, and an operating handover.",
      proof: "A customer deployment they owned end to end, including adoption and handover.",
    },
    {
      title: "AI Solutions Architect", focus: "Architecture & integration", icon: Network,
      summary: "Translate business requirements into a design for models, data, integrations, security, and deployment.",
      deliverable: "A solution design, integration map, technical trade-offs, and implementation plan.",
      proof: "An architecture they took into production and how they handled security, cost, and reliability.",
    },
    {
      title: "Applied AI Engineer", focus: "AI applications & agents", icon: Code2,
      summary: "Build application features that use language models, retrieval, or agents with tool access and appropriate human review.",
      deliverable: "An integrated AI application with tested workflows, fallbacks, and acceptance criteria.",
      proof: "A working feature with evidence of quality, latency, cost, and failure handling.",
    },
    {
      title: "AI Platform Engineer", focus: "MLOps & production reliability", icon: Layers3,
      summary: "Build and operate the shared infrastructure teams use to release, monitor, and run AI systems reliably.",
      deliverable: "Deployment pipelines, production monitoring, cost controls, and a rollback playbook.",
      proof: "A platform they operated in production and how they handled incidents, spend, and releases.",
    },
    {
      title: "Data Engineer", focus: "Pipelines & AI-ready data", icon: Database,
      summary: "Connect source systems and make business data reliable, traceable, and accessible for analytics and AI.",
      deliverable: "Tested data pipelines, quality checks, lineage, and monitoring for data freshness.",
      proof: "A pipeline with clear service objectives and examples of how they fixed quality or freshness issues.",
    },
    {
      title: "AI Evaluation Engineer", focus: "Quality & release readiness", icon: ClipboardCheck,
      summary: "Measure whether an AI workflow meets agreed quality and safety thresholds across representative examples and failure cases.",
      deliverable: "A benchmark dataset, evaluation suite, release criteria, and a regression report.",
      proof: "An evaluation suite that caught real failures and influenced a release decision.",
    },
    {
      title: "AI Product Lead", focus: "Use cases & product outcomes", icon: Target,
      summary: "Own the use-case backlog, acceptance criteria, and adoption measures for a specific AI product or workflow.",
      deliverable: "A prioritized backlog, pilot scorecard, user feedback plan, and rollout decision criteria.",
      proof: "A pilot where user evidence changed priorities or drove a decision to scale.",
    },
  ],
  adoption: [
    {
      title: "AI Governance Lead", focus: "Policy, controls & evidence", icon: ListChecks,
      summary: "Turn an organization’s AI policies into practical approval steps, risk reviews, and evidence requirements.",
      deliverable: "A use-case register, risk classification, approval workflow, and review checklist.",
      proof: "A governance process that teams used to approve and monitor real deployments.",
    },
    {
      title: "AI Security Engineer", focus: "Technical safeguards", icon: Shield,
      summary: "Design and verify safeguards for sensitive data, user and agent access, and third-party model integrations.",
      deliverable: "A threat model, access controls, security test evidence, and monitoring requirements.",
      proof: "Control designs and evidence they used to validate a production AI deployment.",
    },
    {
      title: "Power Platform Developer", focus: "Business apps & workflow automation", icon: Workflow,
      summary: "Work with business users to build Power Apps and Power Automate workflows for approvals, tracking, and internal operations.",
      deliverable: "A deployed app, documented workflows, access rules, and a support handover.",
      proof: "A production app with evidence of permissions, deployment, and real user adoption.",
    },
    {
      title: "AI Adoption & Change Lead", focus: "Workflow change & enablement", icon: Users,
      summary: "Help business teams redesign how work gets done, train users, and measure whether the new workflow is taking hold.",
      deliverable: "A rollout plan, training materials, feedback loops, and an adoption scorecard.",
      proof: "A change program with evidence of sustained use or measurable process improvement.",
    },
  ],
};

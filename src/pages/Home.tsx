import { useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, ChartNoAxesCombined, CircleDollarSign, Code2, Database, Settings2 } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-business.jpg";
import logo from "@/assets/logo.svg";
import "./Home.css";

const roles = [
  { title: "Fractional CFO", focus: "Finance & capital", icon: CircleDollarSign, summary: "Build a clearer view of cash, margins, and capital needs for the decisions ahead.", deliverable: "A cash-flow forecast, management reporting cadence, and an agreed financial plan." },
  { title: "Fractional CTO", focus: "Product & engineering", icon: Code2, summary: "Make technology and engineering decisions that support the product roadmap.", deliverable: "An engineering roadmap with priorities, ownership, and architecture decisions." },
  { title: "Fractional COO", focus: "Operations & delivery", icon: Settings2, summary: "Bring structure to operations when growth outpaces existing processes.", deliverable: "A prioritized operating plan and a review cadence for delivery, quality, and capacity." },
  { title: "Fractional CMO", focus: "Marketing & growth", icon: ChartNoAxesCombined, summary: "Clarify positioning and align marketing activity with commercial goals.", deliverable: "A go-to-market plan, channel priorities, and a way to track demand generation." },
  { title: "Fractional CIO", focus: "IT & transformation", icon: BriefcaseBusiness, summary: "Prioritize systems, investment, and delivery across a changing IT landscape.", deliverable: "A technology portfolio review and a sequenced transformation roadmap." },
  { title: "Fractional CDO", focus: "Data & analytics", icon: Database, summary: "Make reporting and governance serve the decisions your teams make every day.", deliverable: "A data ownership model and a shortlist of analytics priorities tied to business decisions." },
];

const steps = [
  { title: "Describe the need", copy: "Share the business challenge, the decisions on the table, and when you need someone to start." },
  { title: "Agree the scope", copy: "Set the mandate, time commitment, deliverables, and the criteria you’ll use to evaluate progress." },
  { title: "Start the engagement", copy: "Give the executive the context and access they need, then review progress against the agreed priorities." },
];

const inbox = "cloudcxo@rightsense.in";
const joinEmail = `mailto:${inbox}?subject=${encodeURIComponent("CloudCXO executive network")}`;

function requestEmail(role?: string) {
  const subject = role ? `CloudCXO inquiry | ${role}` : "CloudCXO leadership inquiry";
  const body = "Hello CloudCXO,\n\nWe’d like to discuss a leadership requirement.\n\nCompany:\nBusiness priority:\nTarget start date:\n";
  return `mailto:${inbox}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function Home({ marketing = false }: { marketing?: boolean }) {
  const [roleIndex, setRoleIndex] = useState(0);
  const role = roles[roleIndex];
  const Content = marketing ? "main" : "div";
  return (
    <div className="cx-home">
      {marketing && (
        <header className="cx-header">
          <div className="cx-wrap cx-header-inner">
            <a href="#top" aria-label="CloudCXO home"><img src={logo} alt="CloudCXO" width="125" height="50" /></a>
            <nav aria-label="Main navigation"><a href="#expertise">Expertise</a><a href="#process">How it works</a><a href="#executives">For executives</a></nav>
            <a className="cx-button cx-small" href="#contact">Talk to CloudCXO</a>
          </div>
        </header>
      )}
      <Content>
      <section className="cx-hero" id="top">
        <div className="cx-wrap cx-hero-grid">
          <div className="cx-hero-copy">
            <p className="cx-label">Fractional executive leadership</p>
            <h1>Senior leadership for your next big decision.</h1>
            <p>Bring experienced C-level leadership into your business for a defined mandate, a period of change, or an ongoing part-time role.</p>
            <div className="cx-actions">
              {marketing ? <a href="#contact" className="cx-button">Find an executive</a> : <Link to="/request-cxo" className="cx-button">Find an executive</Link>}
              <a href="#expertise" className="cx-button cx-outline">Explore expertise</a>
            </div>
          </div>
          <figure className="cx-hero-image"><img src={heroImage} width="1920" height="1080" alt="Executives discussing an operating plan around a meeting table" /></figure>
        </div>
        <div className="cx-wrap cx-engagements" aria-label="Engagement options">
          <div><strong>Fractional</strong><span>Ongoing leadership, part-time</span></div>
          <div><strong>Interim</strong><span>Cover a leadership gap</span></div>
          <div><strong>Project-based</strong><span>Deliver a specific mandate</span></div>
        </div>
      </section>
      <section id="expertise" className="cx-wrap cx-section" aria-labelledby="expertise-title">
        <div className="cx-section-title"><p className="cx-label">Executive expertise</p><h2 id="expertise-title">What decision needs an owner?</h2><p>Explore the roles and the kind of work each engagement can cover.</p></div>
        <div className="cx-expertise">
          <div className="cx-role-list" role="group" aria-label="Explore executive roles">
            {roles.map(({ title, focus, icon: Icon }, index) => (
              <button key={title} type="button" className="cx-role" aria-pressed={index === roleIndex} onClick={() => setRoleIndex(index)}>
                <Icon size={19} aria-hidden="true" /><span><strong>{title}</strong><small>{focus}</small></span>
              </button>
            ))}
          </div>
          <div className="cx-role-detail" aria-live="polite">
            <p className="cx-label">{role.focus}</p><h3>{role.title}</h3><p>{role.summary}</p>
            <div className="cx-deliverable"><strong>Example engagement deliverables</strong><p>{role.deliverable}</p></div>
            {marketing ? <a className="cx-inline" href={requestEmail(role.title)}>Discuss this role <ArrowUpRight size={16} aria-hidden="true" /></a> : <Link className="cx-inline" to={`/cxos/${role.title.split(" ")[1]}`}>Explore this role <ArrowUpRight size={16} aria-hidden="true" /></Link>}
          </div>
        </div>
      </section>
      <section id="process" className="cx-process" aria-labelledby="process-title">
        <div className="cx-wrap cx-section">
          <div className="cx-section-title"><p className="cx-label">How it works</p><h2 id="process-title">From requirement to engagement.</h2></div>
          <ol className="cx-steps">
            {steps.map(({ title, copy }) => <li key={title}><h3>{title}</h3><p>{copy}</p></li>)}
          </ol>
        </div>
      </section>
      <section id="contact" className="cx-wrap cx-section cx-contact" aria-label="Contact CloudCXO">
        <article className="cx-contact-business"><p className="cx-label">For businesses</p><h2>Tell us what needs to move forward.</h2><p>Share the role, the business priority, and the outcome you want the executive to own.</p>
          {marketing ? <a className="cx-button" href={requestEmail()}>Email a leadership requirement</a> : <Link className="cx-button" to="/request-cxo">Submit a leadership requirement</Link>}
        </article>
        <article id="executives"><p className="cx-label">For executives</p><h2>Join the CloudCXO network.</h2><p>Tell us where you’ve led teams, the mandates you take on, and your availability.</p>
          {marketing ? <a className="cx-button cx-outline" href={joinEmail}>Email your interest</a> : <Link className="cx-button cx-outline" to="/register">Register your interest</Link>}
        </article>
      </section>
      </Content>
      {marketing && <footer className="cx-footer"><div className="cx-wrap"><div><img src={logo} alt="CloudCXO" width="105" height="42" /><p>By RightSense Technologies</p></div><a href={`mailto:${inbox}`}>{inbox}</a></div></footer>}
    </div>
  );
}

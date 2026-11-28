import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-business.jpg";
import logo from "@/assets/logo.svg";
import { roleCatalog, roleCategories } from "@/data/roleCatalog";
import type { RoleCategory } from "@/data/roleCatalog";
import "./Home.css";

const steps = [
  { title: "Describe the need", copy: "Share the business challenge, the decisions on the table, and when you need someone to start." },
  { title: "Agree the scope", copy: "Set the mandate, time commitment, deliverables, and the criteria you’ll use to evaluate progress." },
  { title: "Start the engagement", copy: "Give the executive or specialist the context and access they need, then review progress against the agreed priorities." },
];

const inbox = "cloudcxo@rightsense.in";

function requestEmail(role?: string) {
  const subject = role ? `CloudCXO inquiry | ${role}` : "CloudCXO engagement inquiry";
  const body = "Hello CloudCXO,\n\nWe’d like to discuss an engagement.\n\nCompany:\nBusiness priority:\nTarget start date:\n";
  return `mailto:${inbox}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function Home({ marketing = false }: { marketing?: boolean }) {
  const [selection, setSelection] = useState<{ category: RoleCategory; index: number }>({
    category: "executives",
    index: 0,
  });
  const activeCategory = roleCategories.find(({ id }) => id === selection.category)!;
  const roles = roleCatalog[selection.category];
  const role = roles[selection.index];
  const Content = marketing ? "main" : "div";
  return (
    <div className="cx-home">
      {marketing && (
        <header className="cx-header">
          <div className="cx-wrap cx-header-inner">
            <a href="#top" aria-label="CloudCXO home"><img src={logo} alt="CloudCXO" width="125" height="50" /></a>
            <nav aria-label="Main navigation"><a href="#expertise">Explore roles</a><a href="/marketplace">Requirements</a><a href="#executives">Join the network</a></nav>
            <a className="cx-button cx-small" href="#contact">Talk to CloudCXO</a>
          </div>
        </header>
      )}
      <Content>
      <section className="cx-hero" id="top">
        <div className="cx-wrap cx-hero-grid">
          <div className="cx-hero-copy">
            <p className="cx-label">Fractional executives &amp; AI specialists</p>
            <h1>Senior leadership for your next big decision.</h1>
            <p>Find a fractional executive to own the mandate or an AI specialist to take a workflow from discovery through rollout.</p>
            <div className="cx-actions">
              {marketing ? <a href="#contact" className="cx-button">Find an executive</a> : <Link to="/request-cxo" className="cx-button">Find an executive</Link>}
              <a href="#expertise" className="cx-button cx-outline" onClick={() => setSelection({ category: "aiDelivery", index: 0 })}>Explore AI delivery roles</a>
              {marketing && <a href="/marketplace" className="cx-button cx-outline">Browse requirements</a>}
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
        <div className="cx-section-title">
          <p className="cx-label">CloudCXO role explorer</p>
          <h2 id="expertise-title">Find the right role for the mandate.</h2>
        </div>
        <div className="cx-role-filters" role="group" aria-label="Role categories">
          {roleCategories.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === selection.category}
              onClick={() => setSelection({ category: id, index: 0 })}>
              {label}
            </button>
          ))}
        </div>
        <p className="cx-category-description">{activeCategory.description}</p>
        <div className="cx-expertise">
          <div className="cx-role-list" role="group" aria-label={activeCategory.label}>
            {roles.map(({ title, focus, icon: Icon }, index) => (
              <button key={title} type="button" className="cx-role" aria-pressed={index === selection.index}
                onClick={() => setSelection({ category: selection.category, index })}>
                <Icon size={19} aria-hidden="true" /><span><strong>{title}</strong><small>{focus}</small></span>
              </button>
            ))}
          </div>
          <div className="cx-role-detail" aria-live="polite">
            <p className="cx-label">{role.focus}</p><h3>{role.title}</h3><p>{role.summary}</p>
            <div className="cx-deliverable"><strong>Example engagement deliverables</strong><p>{role.deliverable}</p></div>
            <div className="cx-deliverable"><strong>What to ask for</strong><p>{role.proof}</p></div>
            {!marketing && role.directoryCode
              ? <Link className="cx-inline" to={`/cxos/${role.directoryCode}`}>Explore this role <ArrowUpRight size={16} aria-hidden="true" /></Link>
              : <a className="cx-inline" href={requestEmail(role.title)}>Discuss this role <ArrowUpRight size={16} aria-hidden="true" /></a>}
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
        <article className="cx-contact-business"><p className="cx-label">For businesses</p><h2>Tell us what needs to move forward.</h2><p>Share the role, business priority, and outcome you want the engagement to deliver.</p>
          {marketing ? <a className="cx-button" href="/marketplace?view=customer">Register and post a requirement</a> : <Link className="cx-button" to="/request-cxo">Submit a leadership requirement</Link>}
        </article>
        <article id="executives"><p className="cx-label">For executives &amp; specialists</p><h2>Join the CloudCXO network.</h2><p>Tell us about the mandates you’ve led or systems you’ve delivered, and when you’re available.</p>
          {marketing ? <a className="cx-button cx-outline" href="/marketplace?view=candidate">Register as a candidate</a> : <Link className="cx-button cx-outline" to="/register">Register your interest</Link>}
        </article>
      </section>
      </Content>
      {marketing && <footer className="cx-footer"><div className="cx-wrap"><div><img src={logo} alt="CloudCXO" width="105" height="42" /><p>By RightSense Technologies</p></div><a href={`mailto:${inbox}`}>{inbox}</a></div></footer>}
    </div>
  );
}

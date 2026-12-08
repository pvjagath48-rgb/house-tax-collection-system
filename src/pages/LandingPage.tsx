import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  CircleHelp,
  FileCheck2,
  Fingerprint,
  Landmark,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import Brand from '../components/Brand';
import BackendStatus from '../components/BackendStatus';
import HouseScene from '../components/HouseScene';
import { formatRupees } from '../lib/data';

gsap.registerPlugin(ScrollTrigger);

function TaxEstimator() {
  const [value, setValue] = useState(5000000);
  const [rate, setRate] = useState(0.8);
  const estimate = useMemo(() => Math.round(value * rate / 100), [value, rate]);

  return (
    <div className="estimator">
      <div className="estimator-head">
        <span className="micro-label">A CLEARER WAY TO PLAN</span>
        <span className="estimator-index">01 — 02</span>
      </div>
      <h3>See how an estimate takes shape.</h3>
      <p>Adjust the inputs to explore a simple percentage-based illustration. Local assessment rules vary.</p>
      <label className="range-field">
        <span><span>Illustrative assessed value</span><strong>{formatRupees(value)}</strong></span>
        <input aria-label="Illustrative property assessed value in Indian rupees" type="range" min="500000" max="25000000" step="50000" value={value} onChange={(event) => setValue(Number(event.target.value))} />
        <span className="range-scale"><small>₹5 lakh</small><small>₹2.5 crore</small></span>
      </label>
      <label className="range-field">
        <span><span>Illustrative rate</span><strong>{rate.toFixed(2)}%</strong></span>
        <input aria-label="Illustrative property tax rate" type="range" min="0.1" max="3" step="0.05" value={rate} onChange={(event) => setRate(Number(event.target.value))} />
        <span className="range-scale"><small>0.10%</small><small>3.00%</small></span>
      </label>
      <div className="estimate-result">
        <span>Illustrative annual amount</span>
        <strong>{formatRupees(estimate)}</strong>
        <small>Assessment value × example rate · not an official tax quote</small>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lenis: Lenis | null = null;
    let ticker: ((time: number) => void) | null = null;
    let context: gsap.Context | undefined;

    if (!reducedMotion) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.9, anchors: true });
      ticker = (time) => lenis?.raf(time * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(ticker);
      gsap.ticker.lagSmoothing(0);

      context = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
          gsap.fromTo(element, { y: 30, autoAlpha: 0 }, {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 88%', once: true },
          });
        });
        gsap.to('.story-orbit', {
          rotation: 12,
          ease: 'none',
          scrollTrigger: { trigger: '.story-section', start: 'top bottom', end: 'bottom top', scrub: 1 },
        });
      });
    }

    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty('--scroll-progress', `${max > 0 ? window.scrollY / max : 0}`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (ticker) gsap.ticker.remove(ticker);
      context?.revert();
      lenis?.destroy();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="landing-page" id="top">
      <div className="scroll-progress" aria-hidden="true" />
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="site-header-inner">
          <Brand />
          <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <a href="#approach" onClick={closeMenu}>Approach</a>
            <a href="#experience" onClick={closeMenu}>Experience</a>
            <a href="#estimate" onClick={closeMenu}>Tax estimate</a>
            <a href="#faq" onClick={closeMenu}>Questions</a>
            <div className="mobile-nav-actions">
              <Link to="/login" onClick={closeMenu}>Sign in <ArrowUpRight size={14} /></Link>
              <Link className="mobile-join-link" to="/register" onClick={closeMenu}>Create an account <ArrowUpRight size={14} /></Link>
            </div>
          </nav>
          <div className="header-actions">
            <Link className="header-signin" to="/login">Sign in</Link>
            <Link className="button button-lime button-small magnetic-button" to="/register">Get started <ArrowUpRight size={14} /></Link>
          </div>
          <button className="icon-button mobile-nav-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section" aria-labelledby="hero-title">
          <div className="hero-light hero-light-one" />
          <div className="hero-light hero-light-two" />
          <div className="hero-grid-lines" aria-hidden="true" />
          <div className="hero-content">
            <motion.div className="hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.75, 0.2, 1] }}>
              <span className="eyebrow"><i /> A MORE CONSIDERED CIVIC EXPERIENCE</span>
              <h1 id="hero-title">A clearer view<br />of <em>what’s yours.</em></h1>
              <p>Property records, tax assessments, and civic support—brought into one calm, secure place.</p>
              <div className="hero-actions">
                <Link className="button button-lime magnetic-button" to="/register">Enter the citizen portal <ArrowUpRight size={17} /></Link>
                <a className="text-link" href="#approach">Discover the approach <ArrowDown size={15} /></a>
              </div>
              <div className="hero-assurance">
                <ShieldCheck size={16} />
                <span>Designed around clear records and responsible access</span>
              </div>
            </motion.div>
            <div className="hero-stage">
              <div className="stage-vignette" />
              <div className="stage-grid" />
              <div className="scene-wrap"><HouseScene /></div>
              <div className="scene-label scene-label-top"><span>FIG. 01</span><i /> CIVIC ARCHITECTURE</div>
              <div className="scene-label scene-label-bottom"><span>MODEL / 001</span><span>MOVE TO EXPLORE</span></div>
              <div className="scene-readout">
                <span className="readout-dot" />
                <span>PROPERTY INTELLIGENCE</span>
                <span className="readout-value">EST. / IN</span>
              </div>
            </div>
          </div>
          <div className="hero-bottom">
            <BackendStatus />
            <a className="scroll-cue" href="#approach"><span>SCROLL TO EXPLORE</span><span className="scroll-cue-line" /></a>
            <span className="hero-coordinate">12°58' N&nbsp;&nbsp; 77°35' E</span>
          </div>
          <div className="hero-index">01 <span>/</span> 09</div>
        </section>

        <section className="intro-section story-section" id="approach">
          <div className="intro-meta" data-reveal><span className="section-index">01 / THE PROMISE</span><span className="micro-label">CIVIC, CONSIDERED.</span></div>
          <div className="intro-grid">
            <div className="intro-title" data-reveal>
              <p className="eyebrow">A better relationship with the everyday</p>
              <h2>Public services,<br /><span>with a human point of view.</span></h2>
            </div>
            <div className="intro-copy" data-reveal>
              <p>Property tax is more than a transaction. It’s a record of where we live and how our neighbourhoods grow. House Tax brings that story into focus—with transparent information, respectful access, and support that feels close at hand.</p>
              <Link className="line-link" to="/login">A more personal view <ArrowRight size={15} /></Link>
            </div>
          </div>
          <div className="story-visual" data-reveal>
            <div className="story-visual-noise" />
            <div className="story-orbit story-orbit-one" />
            <div className="story-orbit story-orbit-two" />
            <div className="story-coordinate">WARD / 00<br />CIVIC RECORDS</div>
            <div className="story-graphic">
              <div className="story-graphic-building">
                <span /><span /><span /><span /><span /><span />
                <i />
              </div>
              <div className="story-graphic-ground" />
            </div>
            <div className="story-caption"><span>01</span><span>Every address has a story.<br />Every record should be clear.</span><span>HOUSE TAX / DIGITAL CIVIC SERVICES</span></div>
          </div>
        </section>

        <section className="experience-section" id="experience">
          <div className="section-heading" data-reveal>
            <span className="section-index">02 / THE EXPERIENCE</span>
            <h2>Thoughtful by design.<br /><span>Useful by nature.</span></h2>
            <p>Every feature starts with a simple question: what would make civic information easier to understand?</p>
          </div>
          <div className="feature-grid">
            <article className="feature-editorial feature-editorial-large" data-reveal>
              <div className="feature-visual feature-visual-property">
                <div className="property-blueprint">
                  <div className="blueprint-ruler ruler-horizontal"><span>12.00 M</span></div>
                  <div className="blueprint-ruler ruler-vertical"><span>08.40 M</span></div>
                  <div className="blueprint-house"><span /><span /><span /><i /></div>
                  <div className="blueprint-pin"><Building2 size={15} /></div>
                  <span className="blueprint-coordinate">PROPERTY / 3D REFERENCE</span>
                </div>
                <span className="feature-number">01</span>
              </div>
              <div className="feature-copy">
                <span className="micro-label">RECORDS, MADE CLEAR</span>
                <h3>Your property,<br />in full perspective.</h3>
                <p>Bring addresses, assessment details, and due dates together in one considered view.</p>
                <Link to="/login" className="circle-arrow" aria-label="View property portal"><ArrowUpRight size={17} /></Link>
              </div>
            </article>
            <article className="feature-editorial" data-reveal>
              <div className="feature-visual feature-visual-assessment">
                <div className="assessment-lines"><span /><span /><span /><span /></div>
                <div className="assessment-symbol"><span>₹</span><i /></div>
                <div className="assessment-annotation">ASSESSMENT / TRANSPARENT</div>
                <span className="feature-number">02</span>
              </div>
              <div className="feature-copy">
                <span className="micro-label">A MORE LEGIBLE PROCESS</span>
                <h3>Understand what<br />goes into a figure.</h3>
                <p>Explore an illustrative calculation, with the method and assumptions in plain view.</p>
                <a href="#estimate" className="circle-arrow" aria-label="Explore the illustrative tax estimate"><ArrowUpRight size={17} /></a>
              </div>
            </article>
            <article className="feature-editorial" data-reveal>
              <div className="feature-visual feature-visual-support">
                <div className="support-orbit"><div /><div /><div /></div>
                <div className="support-mark"><CircleHelp size={35} strokeWidth={1} /></div>
                <div className="support-status"><span /> A HUMAN RESPONSE, TRACKED</div>
                <span className="feature-number">03</span>
              </div>
              <div className="feature-copy">
                <span className="micro-label">HELP THAT STAYS IN VIEW</span>
                <h3>A clear path<br />to civic support.</h3>
                <p>Raise a request, keep its reference, and follow its status from your account.</p>
                <Link to="/login" className="circle-arrow" aria-label="Open help and support"><ArrowUpRight size={17} /></Link>
              </div>
            </article>
          </div>
          <div className="feature-footnote" data-reveal><span className="footnote-mark">NOTE / 01</span><span>Live records appear only after your municipal project has connected its verified database. This experience never presents sample tax data as a real account.</span></div>
        </section>

        <section className="estimate-section" id="estimate">
          <div className="estimate-copy" data-reveal>
            <span className="section-index">03 / INDIAN RUPEES</span>
            <h2>Clarity begins<br />with <em>context.</em></h2>
            <p>Explore how a simple percentage-based illustration works. Real assessments depend on the rules and verified records set by the relevant local authority.</p>
            <div className="estimate-note"><BadgeCheck size={16} /><span>Illustration only. Not a bill, payment request, or official assessment.</span></div>
          </div>
          <div className="estimate-tool" data-reveal><TaxEstimator /></div>
          <div className="estimate-background-mark" aria-hidden="true">₹</div>
        </section>

        <section className="principles-section">
          <div className="principles-head" data-reveal>
            <span className="section-index">04 / BUILT ON PRINCIPLE</span>
            <h2>Trust is a feature.</h2>
          </div>
          <div className="principles-grid">
            <article data-reveal><span className="principle-index">01</span><Fingerprint size={19} /><h3>Your records stay yours.</h3><p>Role-aware access and database policies protect information between residents and authorized staff.</p></article>
            <article data-reveal><span className="principle-index">02</span><FileCheck2 size={19} /><h3>Every step has a record.</h3><p>Assessments, requests, and permitted staff actions are designed around accountable records.</p></article>
            <article data-reveal><span className="principle-index">03</span><Landmark size={19} /><h3>Built for public service.</h3><p>A clear digital interface for residents—not a substitute for official municipal notices or procedures.</p></article>
          </div>
        </section>

        <section className="faq-section" id="faq">
          <div className="faq-title" data-reveal><span className="section-index">05 / GOOD TO KNOW</span><h2>Before you<br />get started.</h2><p>Clear answers, no small print.</p></div>
          <div className="faq-list" data-reveal>
            <details><summary>Is this connected to my local municipality? <ChevronDown size={16} /></summary><p>This project is a civic-service prototype. It is not an officially authorized municipal portal. Use it with real resident data only after your municipality has approved the service and configured its database.</p></details>
            <details><summary>Will I be charged if I use the payment feature? <ChevronDown size={16} /></summary><p>No live payment gateway is connected. The project can create a clearly labelled demo payment intent only; it cannot collect money or mark a tax as paid.</p></details>
            <details><summary>What happens to my property and account data? <ChevronDown size={16} /></summary><p>Account and property information should be accessed only through Supabase authentication and row-level security. The database migrations must be applied and verified before account workflows can operate.</p></details>
          </div>
        </section>

        <section className="closing-section">
          <div className="closing-light" />
          <div className="closing-content" data-reveal>
            <span className="eyebrow"><i /> A CLEARER CIVIC EXPERIENCE</span>
            <h2>Make room<br />for <em>better service.</em></h2>
            <p>When your municipality is ready, House Tax gives residents a more thoughtful place to begin.</p>
            <div className="closing-actions">
              <Link className="button button-lime" to="/register">Create a resident account <ArrowUpRight size={17} /></Link>
              <Link className="line-link" to="/login">Already have access? <ArrowRight size={15} /></Link>
            </div>
          </div>
          <div className="closing-side-note">A RESPONSIBLE DIGITAL CIVIC SERVICE<br />BUILT FOR CLARITY.</div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand"><Brand /><p>Property tax, with a clearer point of view.</p><span className="footer-legal">An educational prototype—not an official government service.</span></div>
          <div className="footer-links"><span className="micro-label">EXPLORE</span><a href="#approach">Our approach</a><a href="#experience">Portal experience</a><a href="#estimate">Illustrative estimate</a></div>
          <div className="footer-links"><span className="micro-label">YOUR PORTAL</span><Link to="/login">Sign in <ArrowUpRight size={12} /></Link><Link to="/register">Resident registration <ArrowUpRight size={12} /></Link><Link to="/forgot-password">Reset password <ArrowUpRight size={12} /></Link></div>
          <div className="footer-links"><span className="micro-label">SERVICE STATUS</span><BackendStatus /><span className="footer-no-payments"><Sparkles size={13} /> No live payments</span></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} HOUSE TAX</span><span>DESIGNED FOR CLEARER CIVIC RECORDS</span><a href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>BACK TO TOP ↑</a></div>
      </footer>
    </div>
  );
}

import { useEffect, useState } from 'react';
import AdminApp from './AdminApp';
import './public-updates.css';
import {
  usePublicChurchData,
  PublicAnnouncements,
  PublicEventCards,
  PublicSermonCards,
  PublicGalleryGrid,
    PublicHistoryGallery,
  PublicProjects,
  PublicServiceCards,
  PublicContactForm,
} from './PublicChurchContent';
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Play,
  MapPin,
  HeartHandshake,
  Cross,
  Sparkles,
  Facebook,
  Mail,
  Phone,
  MessageCircle,
  Camera,
  Radio,
  Search,
  ExternalLink,
  Users,
} from 'lucide-react';

const address = '51, Adisa Akintoye Street, Ketu, Lagos State, Nigeria';

const navItems = [
  ['Home', 'home'],
  ['About Us', 'about'],
  ['Our Shepherd', 'shepherd'],
  ['Our History', 'history'],
  ['Church Projects', 'projects'],
  ['Services', 'services'],
  ['Events', 'events'],
  ['Sermons', 'sermons'],
  ['Gallery', 'gallery'],
  ['Live Stream', 'live'],
  ['Contact', 'contact'],
];

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a
      className={`brand ${compact ? 'brand-compact' : ''}`}
      href="#home"
      aria-label="CCC New Glory International home"
    >
      <span className="brand-mark">
        <img
          src="/resources/church-logo.jpg"
          alt="CCC New Glory International official church logo"
          style={{ width: '48px', height: '48px', objectFit: 'contain', display: 'block' }}
        />
      </span>
      <span className="brand-copy">
        <strong>CCC NEW GLORY</strong>
        <small>INTERNATIONAL</small>
      </span>
    </a>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="eyebrow">
      <span />
      {children}
      <span />
    </div>
  );
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sermonSearch, setSermonSearch] = useState('');
  const [showBackTop, setShowBackTop] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const publicContent = usePublicChurchData();

  const churchAddress = publicContent.churchInfo?.address || address;
  const churchPhone = String(publicContent.churchInfo?.phone || '').trim();
  const churchWhatsapp = String(publicContent.churchInfo?.whatsapp || '').trim();
  const facebookUrl =
    publicContent.churchInfo?.facebook_url ||
    'https://www.facebook.com/share/1C4Wu79e7P/?mibextid=wwXIfr';

  const eventItems = publicContent.events;

  useEffect(() => {
  const onScroll = () => setShowBackTop(window.scrollY > 400);

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let revealObserver: IntersectionObserver | undefined;
  let activeObserver: IntersectionObserver | undefined;

  if ('IntersectionObserver' in window) {
    if (!prefersReducedMotion) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );

      document.querySelectorAll('main > section:not(.hero)').forEach((section) => {
        section.classList.add('scroll-reveal');
        revealObserver?.observe(section);
      });
    }

    activeObserver = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visibleSections.length > 0) {
          const sectionId = visibleSections[0].target.id;

          if (sectionId) {
            setActiveSection(sectionId);
          }
        }
      },
      {
        rootMargin: '-15% 0px -65% 0px',
        threshold: [0, 0.1, 0.25, 0.5, 0.75],
      }
    );

    navItems.forEach(([, id]) => {
      const section = document.getElementById(id);

      if (section) {
        activeObserver?.observe(section);
      }
    });
  }

  return () => {
    window.removeEventListener('scroll', onScroll);
    revealObserver?.disconnect();
    activeObserver?.disconnect();
  };
}, []);
  const goTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  if (window.location.pathname.startsWith('/admin')) return <AdminApp />;

  const filteredSermons = publicContent.sermons.filter((item) => {
    const query = sermonSearch.toLowerCase().trim();
    return (
      !query ||
      `${item.title || ''} ${item.preacher || ''} ${item.description || ''}`
        .toLowerCase()
        .includes(query)
    );
  });

  return (
    <div className="site-shell">
      <div className="topline">
        <span>✦ &nbsp; A PLACE OF WORSHIP, PRAYER, FAITH AND DIVINE ENCOUNTER</span>
        <span className="topline-address">
          <MapPin size={13} /> Ketu, Lagos, Nigeria
        </span>
      </div>

      <header className="site-header">
        <Brand />
        <nav
  id="main-navigation"
  className={menuOpen ? 'nav-open' : ''}
  aria-label="Main navigation"
>
          {navItems.map(([label, id]) => (
           <a
  key={id}
  href={`#${id}`}
  className={activeSection === id ? 'active' : ''}
  aria-current={activeSection === id ? 'location' : undefined}
  onClick={() => setMenuOpen(false)}
>
  {label}
</a>
          ))}
        </nav>
        <a className="nav-live" href="#live">
          <Play size={14} fill="currentColor" /> Watch Live
        </a>
        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

     <main>
  {publicContent.loading && (
    <div className="public-loading" role="status" aria-live="polite">
      <span className="loading-spinner" aria-hidden="true" />
      <span>Loading church information...</span>
    </div>
  )}

  {publicContent.error && (
    <div className="public-error" role="alert">
      <p>{publicContent.error}</p>
      <button
        type="button"
        className="btn btn-gold"
        onClick={publicContent.retry}
        disabled={publicContent.loading}
      >
        {publicContent.loading ? 'Retrying...' : 'Try Again'}
      </button>
    </div>
  )}

  <section className="hero" id="home">
          <div className="hero-pattern" />
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-content">
            <SectionEyebrow>WELCOME TO OUR CHURCH</SectionEyebrow>
            <h1>
              Welcome to a place
              <br />
              of <em>Glory, Faith</em> and
              <br />
              Divine Encounter.
            </h1>
            <p>
              Experience the transforming power of God's presence through
              worship, prayer, the Word and fellowship.
            </p>
            <div className="hero-actions">
              <a className="btn btn-gold" href="#services">
                Join Us for Worship <ArrowRight size={17} />
              </a>
              <a className="btn btn-outline" href="#live">
                <Play size={15} /> Watch Live
              </a>
            </div>
            <div className="hero-foot">
              <span className="hero-cross">✝</span>
              <span>One family. One faith. One glorious experience.</span>
            </div>
          </div>
          <div className="hero-side-note">
            <span>CCC</span>
            <i />
            NEW GLORY INTERNATIONAL
          </div>
          <div className="hero-bottom">
            <span>01 — WORSHIP</span>
            <span>FAITH · FELLOWSHIP · TRANSFORMATION</span>
          </div>
        </section>

        <PublicAnnouncements items={publicContent.announcements} />

        <section className="welcome section-pad" id="about">
          <div className="welcome-image">
            <div className="image-frame community-photo-frame">
              {publicContent.photos.find(
                (photo) => String(photo.category || '').toLowerCase() === 'community',
              ) ? (
                <img
                  src={
                    publicContent.photos.find(
                      (photo) => String(photo.category || '').toLowerCase() === 'community',
                    )!.image_url
                  }
                  alt="CCC New Glory International church community"
                  loading="lazy"
                />
              ) : (
                <div className="community-photo-empty">
                  <Users size={42} />
                  <strong>OUR CHURCH COMMUNITY</strong>
                  <small>Add a photo in Admin → Gallery → Community</small>
                </div>
              )}
            </div>
            <div className="image-caption">
              <span className="caption-cross">✦</span>
              <span>Worship. Prayer. Fellowship.</span>
            </div>
          </div>

          <div className="welcome-copy">
            <SectionEyebrow>WHO WE ARE</SectionEyebrow>
            <h2>
              Welcome to <em>New Glory.</em>
            </h2>
            <p className="lead">
              A home for worship, a place for prayer, and a community growing
              together in faith.
            </p>
            <p>
              CCC New Glory International is a Celestial Church of Christ
              ministry in Ketu, Lagos. We warmly welcome you to join us as we
              gather in worship, seek God in prayer, study His Word and share in
              Christian fellowship.
            </p>
            <p>
              Whether you are visiting for the first time or returning to
              worship with us, there is a place for you here.
            </p>
            <a className="text-link" href="#contact">
              Discover our church <ArrowUpRight size={17} />
            </a>
            <div className="welcome-values">
              <div>
                <Cross />
                <strong>Faith</strong>
                <small>Rooted in God's Word</small>
              </div>
              <div>
                <HeartHandshake />
                <strong>Fellowship</strong>
                <small>Growing together</small>
              </div>
              <div>
                <Sparkles />
                <strong>Worship</strong>
                <small>Seeking His presence</small>
              </div>
            </div>
          </div>
        </section>

        <section className="shepherd-section section-pad" id="shepherd">
          <div className="shepherd-copy">
            <SectionEyebrow>OUR SPIRITUAL LEADERSHIP</SectionEyebrow>
            <h2>
              Guided by faith.
              <br />
              <em>Grounded in the Word.</em>
            </h2>
            <p className="lead">Meet our Shepherd</p>
            <p>
              We are led by Prophet Tijesuni Adenuga, Shepherd of CCC New Glory
              International. Our church remains committed to worship, prayer,
              faith and the spreading of God's Word.
            </p>
            <div className="shepherd-name">
              <strong>PROPHET TIJESUNI ADENUGA</strong>
              <span>Shepherd, CCC New Glory International</span>
            </div>
            <a className="btn btn-gold" href="#contact">
              Connect with the church <ArrowRight size={17} />
            </a>
          </div>

          <div className="shepherd-portrait">
            <div className="portrait-border">
              <img
                className="portrait-photo"
                src="/resources/prophet-tijesuni-adenuga.jpeg"
                alt="Prophet Tijesuni Adenuga, Shepherd of CCC New Glory International"
                style={{
                  width: '100%',
                  height: '390px',
                  objectFit: 'cover',
                  objectPosition: 'center top',
                  display: 'block',
                }}
              />
              <div className="portrait-plaque">
                <span>THE SHEPHERD</span>
                <strong>Prophet Tijesuni Adenuga</strong>
              </div>
            </div>
            <div className="portrait-stamp">
              CCC
              <br />
              <b>✦</b>
              <br />
              NEW GLORY
            </div>
          </div>
        </section>

        <PublicHistoryGallery items={publicContent.photos} />
        <PublicProjects items={publicContent.projects} />

        <section className="services section-pad" id="services">
          <div className="section-heading centered">
            <SectionEyebrow>GATHER WITH US</SectionEyebrow>
            <h2>
              Worship & <em>Services</em>
            </h2>
            <p>
              There is a place for you in every gathering. Come worship, pray
              and grow with us.
            </p>
          </div>
          <PublicServiceCards items={publicContent.services} />
        </section>

        <section className="events section-pad" id="events">
          <div className="section-heading split-heading">
            <div>
              <SectionEyebrow>BE PART OF WHAT'S HAPPENING</SectionEyebrow>
              <h2>
                Church <em>Events</em>
              </h2>
            </div>
            <p>
              Special programmes, celebrations and moments of fellowship at
              New Glory.
            </p>
          </div>
          <PublicEventCards items={eventItems} />
        </section>

        <section className="verse-band">
          <div className="verse-decoration">“</div>
          <SectionEyebrow>A WORD TO HOLD ONTO</SectionEyebrow>
          <blockquote>
            “Your word is a lamp to my feet
            <br />
            and a light to my path.”
          </blockquote>
          <span className="verse-reference">PSALM 119:105</span>
        </section>

        <section className="sermons section-pad" id="sermons">
          <div className="section-heading split-heading">
            <div>
              <SectionEyebrow>GROW IN THE WORD</SectionEyebrow>
              <h2>
                Sermons & <em>Messages</em>
              </h2>
            </div>
            <p>Watch, listen and revisit messages from our worship gatherings.</p>
          </div>
          <div className="sermon-tools">
            <div className="search-box">
              <Search size={17} />
              <input
                value={sermonSearch}
                onChange={(event) => setSermonSearch(event.target.value)}
                placeholder="Search sermons"
              />
            </div>
            <span>VIDEO LIBRARY</span>
          </div>
          {filteredSermons.length > 0 ? (
            <PublicSermonCards items={filteredSermons} />
          ) : (
            <div className="empty-library">
              <div className="play-ring">
                <Play size={22} />
              </div>
              <strong>
                {sermonSearch ? 'No matching sermons yet' : 'Sermon library coming soon'}
              </strong>
              <p>
                {sermonSearch
                  ? 'Try another search when messages have been published.'
                  : 'Sermon videos and TikTok links will appear here when published by the church.'}
              </p>
            </div>
          )}
        </section>

        <section className="live-section section-pad" id="live">
          <div className="live-copy">
            <SectionEyebrow>WORSHIP WITH US ONLINE</SectionEyebrow>
            <h2>
              Stay connected.
              <br />
              <em>Wherever you are.</em>
            </h2>
            <p>
              Join CCC New Glory International online during our live worship
              broadcasts.
            </p>
            <div className="offline-pill">
              <span /> WE ARE CURRENTLY OFFLINE
            </div>
            <p className="offline-copy">
              Thank you for visiting CCC New Glory International. Please check
              back during our next worship service.
            </p>
            <a className="btn btn-gold" href={facebookUrl} target="_blank" rel="noreferrer">
              Visit Facebook <Facebook size={17} />
            </a>
          </div>
          <div className="live-player">
            <div className="player-grid" />
            <div className="player-icon">
              <Radio size={36} />
            </div>
            <span className="player-status">
              <i /> OFFLINE
            </span>
            <strong>CCC NEW GLORY INTERNATIONAL</strong>
            <small>LIVE WORSHIP BROADCAST</small>
          </div>
        </section>

        <section className="gallery section-pad" id="gallery">
          <div className="section-heading centered">
            <SectionEyebrow>MOMENTS TO REMEMBER</SectionEyebrow>
            <h2>
              Our Church <em>Gallery</em>
            </h2>
            <p>
              Celebrating worship, thanksgiving, revival and life together as a
              church family.
            </p>
          </div>
          {publicContent.photos.length > 0 ? (
            <PublicGalleryGrid
  items={publicContent.photos.filter(
    photo => String(photo.category || '').trim().toLowerCase() !== 'history'
  )}
/>
          ) : (
            <div className="gallery-empty">
              <Camera size={30} />
              <strong>Church memories will be shared here.</strong>
              <span>
                Photos from Sunday services, praise and worship, thanksgiving
                and special programmes will appear in this gallery.
              </span>
            </div>
          )}
        </section>

        <section className="visit-section" id="contact">
          <div className="visit-decoration">✦</div>
          <SectionEyebrow>YOU ARE WELCOME HERE</SectionEyebrow>
          <h2>
            Come and experience
            <br />
            <em>God's Glory.</em>
          </h2>
          <p>We warmly welcome you to worship and fellowship with us.</p>
          <a
            className="btn btn-gold"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(churchAddress)}`}
            target="_blank"
            rel="noreferrer"
          >
            Plan Your Visit <ArrowUpRight size={17} />
          </a>
        </section>

        <section className="contact-strip section-pad">
          <div>
            <SectionEyebrow>FIND US</SectionEyebrow>
            <h2>
              We look forward
              <br />
              to welcoming you.
            </h2>
          </div>

          <div className="contact-detail">
            <MapPin />
            <div>
              <strong>Our address</strong>
              <span>{churchAddress}</span>
              <a href="mailto:newgloryinternationalmedia@gmail.com">
             <Mail size={15} /> newgloryinternationalmedia@gmail.com
             </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(churchAddress)}`}
                target="_blank"
                rel="noreferrer"
              >
                Get directions <ExternalLink size={13} />
              </a>
            </div>
          </div>

          <div className="contact-detail">
            <Phone />
            <div>
              <strong>Phone & WhatsApp</strong>
              {churchPhone ? (
                <a href={`tel:${churchPhone.replace(/[^\d+]/g, '')}`}>{churchPhone}</a>
              ) : (
                <span>Phone number will be added by the church administrator</span>
              )}
              {churchWhatsapp && (
                <a
                  className="whatsapp-link"
                  href={`https://wa.me/${churchWhatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={15} /> WhatsApp the church
                </a>
              )}
            </div>
          </div>

          <div className="contact-detail">
            <Mail />
            <div>
              <strong>Email & social media</strong>
              <a href="mailto:newgloryinternationalmedia@gmail.com">
  <Mail size={15} /> newgloryinternationalmedia@gmail.com
</a>
              <a href={facebookUrl} target="_blank" rel="noreferrer">
                <Facebook size={15} /> Visit our Facebook page <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </section>

        <PublicContactForm />

       
      </main>

      <footer className="footer">
        <div className="footer-main">
          <div className="footer-brand">
            <Brand />
            <p>
              A place of worship, prayer, faith and divine encounter. We look
              forward to welcoming you.
            </p>
          </div>

          <div className="footer-links">
            <strong>EXPLORE</strong>
            {navItems.slice(0, 5).map(([label, id]) => (
              <a href={`#${id}`} key={id}>
                {label}
              </a>
            ))}
          </div>

          <div className="footer-links">
            <strong>CONNECT</strong>
            <span>{churchAddress}</span>
            <a href="mailto:newgloryinternationalmedia@gmail.com">
            <Mail size={15} /> newgloryinternationalmedia@gmail.com
            </a>
            {churchPhone && (
              <a href={`tel:${churchPhone.replace(/[^\d+]/g, '')}`}>
                <Phone size={15} /> {churchPhone}
              </a>
            )}
            {churchWhatsapp && (
              <a
                href={`https://wa.me/${churchWhatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={15} /> WhatsApp the church
              </a>
            )}
            <a href={facebookUrl} target="_blank" rel="noreferrer">
              <Facebook size={15} /> Facebook page
            </a>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(churchAddress)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={15} /> Get directions
            </a>
          </div>

          <div className="footer-links">
            <strong>JOIN US</strong>
            <a href="#services">Worship with us</a>
            <a href="#events">Upcoming programmes</a>
            <a href="#live">Watch live</a>
            <a href="#contact">Plan your visit</a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 CCC New Glory International. All Rights Reserved.</span>
          <span>ROOTED IN FAITH · UNITED IN LOVE</span>
          
        </div>
      </footer>

      {showBackTop && (
        <button className="back-top" onClick={() => goTo('home')} aria-label="Back to top">
          ↑
        </button>
      )}
    </div>
  );
}

export default App;

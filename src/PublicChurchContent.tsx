import { useEffect, useState, type FormEvent } from 'react';
import { getSupabase } from './lib/supabase';

import { CalendarDays, Play, Send, Download } from 'lucide-react';

export type ChurchContentItem = Record<string, any>;


export function usePublicChurchData() {
  const [events, setEvents] = useState<ChurchContentItem[]>([]);
  const [sermons, setSermons] = useState<ChurchContentItem[]>([]);
  const [photos, setPhotos] = useState<ChurchContentItem[]>([]);
  const [projects, setProjects] = useState<ChurchContentItem[]>([]);
  const [announcements, setAnnouncements] = useState<ChurchContentItem[]>([]);
  const [services, setServices] = useState<ChurchContentItem[]>([]);
  const [live, setLive] = useState<ChurchContentItem | null>(null);
  const [churchInfo, setChurchInfo] = useState<ChurchContentItem | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const client = getSupabase();
    let mounted = true;

    if (!client) {
      setLoading(false);
      setError('The church content service is currently unavailable.');
      return;
    }

    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const [e, s, p, g, a, sv, l, ci] = await Promise.all([
          client.from('events').select('*')
            .eq('is_published', true)
            .order('event_date', { ascending: true }).limit(100),

          client.from('sermons').select('*')
            .eq('is_published', true)
            .order('sermon_date', { ascending: false }).limit(12),

          client.from('church_projects').select('*')
            .eq('is_published', true)
            .order('display_order', { ascending: true })
            .order('created_at', { ascending: false }).limit(20),

         client.from('gallery_images').select('*')
  .eq('is_published', true)
  .order('display_order', { ascending: true })
  .order('created_at', { ascending: false }).limit(300),

          client.from('announcements').select('*')
            .eq('is_published', true)
            .order('created_at', { ascending: false }).limit(5),

          client.from('service_schedules').select('*')
            .eq('is_published', true)
            .order('day_of_week', { ascending: true }).limit(100),

          client.from('livestream_information').select('*')
            .order('updated_at', { ascending: false })
            .limit(1).maybeSingle(),

          client.from('church_information').select('*')
            .order('updated_at', { ascending: false })
            .limit(1).maybeSingle()
        ]);

        if (!mounted) return;

        setEvents(e.data || []);
        setSermons(s.data || []);
        setProjects(p.data || []);
        setPhotos(g.data || []);
        setAnnouncements(a.data || []);
        setServices(sv.data || []);
        setLive(l.data);
        setChurchInfo(ci.data);

        const hasError = [e, s, p, g, a, sv, l, ci]
          .some(result => result.error);

        if (hasError) {
          setError('Some church information could not be loaded. Please try again.');
        }
      } catch {
        if (!mounted) return;

        setError('We could not connect to the church website services. Please check your internet connection and try again.');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void load();

    const channel = client
      .channel('church-public-content')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        void load();
      })
      .subscribe();

    return () => {
      mounted = false;
      void client.removeChannel(channel);
    };
  }, [retryCount]);

  const retry = () => {
    setRetryCount(current => current + 1);
  };

  return {
    events,
    sermons,
    photos,
    projects,
    announcements,
    services,
    live,
    churchInfo,
    loading,
    error,
    retry
  };
}

export function PublicAnnouncements({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;

  return (
    <section className="public-announcements" aria-label="Church announcements">
      <div><strong>CHURCH ANNOUNCEMENTS</strong></div>
      {items.map(item => (
        <article key={item.id}>
          <b>{item.title}</b>
          <span>{item.body}</span>
        </article>
      ))}
    </section>
  );
}


function getLagosDateTimeNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date());

  const get = (type: string) =>
    parts.find(part => part.type === type)?.value || '';

  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

function eventIsPast(item: ChurchContentItem) {
  if (!item.event_date) return false;

  const eventDate = String(item.event_date).slice(0, 10);
  const startTime = item.start_time
    ? String(item.start_time).slice(0, 5)
    : '23:59';

  return `${eventDate}T${startTime}` < getLagosDateTimeNow();
}

function EventCard({ item, past = false }: { item: ChurchContentItem; past?: boolean }) {
  const eventDate = String(item.event_date || '').slice(0, 10);
  const validDate = /^\\d{4}-\\d{2}-\\d{2}$/.test(eventDate);

  const dateLabel = validDate
    ? new Date(`${eventDate}T12:00:00Z`).toLocaleDateString('en-GB', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : 'Date to be announced';

  const timeLabel = item.start_time
    ? String(item.start_time).slice(0, 5)
    : '';
  const flyerDownloadUrl = item.flyer_url
    ? `${item.flyer_url}${item.flyer_url.includes('?') ? '&' : '?'}download`
    : '';

  return (
    <article className="public-dynamic-card event-card event-card-redesigned">
      <div className="event-flyer">
        {item.flyer_url ? (
          <img
            src={item.flyer_url}
            alt={`${item.title || 'Church event'} flyer`}
            loading="lazy"
          />
        ) : (
          <div className="event-artwork">
            <CalendarDays size={42} />
            <strong>CCC NEW GLORY INTERNATIONAL</strong>
            <span>{item.title || 'Church Event'}</span>
          </div>
        )}
        {past && <span className="event-past-label">PAST EVENT</span>}
      </div>

      <div className="event-card-content">
        <div className="event-date-line">
          <CalendarDays size={17} />
          <span>{dateLabel}</span>
          {timeLabel && (
            <span className="event-time">
              {timeLabel} WAT (Lagos time)
            </span>
          )}
        </div>
        <h3>{item.title || 'Church Event'}</h3>

        {item.description && <p>{item.description}</p>}

        {item.venue && (
          <p className="event-venue">
            <strong>Venue:</strong> {item.venue}
          </p>
        )}

        {item.flyer_url && (
          <a
            className="event-download-button"
            href={flyerDownloadUrl}
            download
            target="_blank"
            rel="noreferrer"
            aria-label={`Download flyer for ${item.title || 'church event'}`}
          >
            <Download size={16} />
            Download Flyer
          </a>
        )}
      </div>
    </article>
  );
}

export function PublicEventCards({ items }: { items: ChurchContentItem[] }) {
  const getEventDateTime = (item: ChurchContentItem) =>
    `${String(item.event_date || '9999-12-31').slice(0, 10)}T${String(item.start_time || '23:59:59').slice(0, 8)}`;

  const upcoming = items
    .filter(item => !eventIsPast(item))
    .sort((a, b) =>
      getEventDateTime(a).localeCompare(getEventDateTime(b))
    );

  const past = items
    .filter(eventIsPast)
    .sort((a, b) =>
      getEventDateTime(b).localeCompare(getEventDateTime(a))
    );

  if (!items.length) return null;

  return (
    <div className="event-groups">
      {upcoming.length > 0 && (
        <div className="public-dynamic-grid event-grid-redesigned">
          {upcoming.map(item => (
            <EventCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {past.length > 0 && (
        <section className="past-events">
          <h3>Past Events</h3>
          <div className="public-dynamic-grid event-grid-redesigned">
            {past.map(item => (
              <EventCard key={item.id} item={item} past />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SermonCard({ item, featured = false }: { item: ChurchContentItem; featured?: boolean }) {
  const body = (
    <>
      <div className="sermon-thumbnail">
        {item.thumbnail_url ? (
          <img src={item.thumbnail_url} alt={item.title} loading="lazy" />
        ) : (
          <div className="sermon-thumbnail-placeholder"><span>CCC NEW GLORY</span></div>
        )}
        <span className="sermon-play"><Play size={20} fill="currentColor" /></span>
      </div>
      <div className="sermon-card-copy">
        <small>
          {featured ? 'LATEST SERMON' : 'SERMON'} · {item.preacher || 'CCC New Glory'}
          {item.sermon_date ? ' · ' + new Date(item.sermon_date).toLocaleDateString() : ''}
        </small>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
       {item.youtube_url && <span className="sermon-watch-label"><Play size={14} /> Watch on TikTok</span>}
      </div>
    </>
  );

  return item.youtube_url ? (
    <a
      className={featured ? 'public-dynamic-card sermon-card sermon-featured' : 'public-dynamic-card sermon-card'}
      href={item.youtube_url}
      target="_blank"
      rel="noreferrer"
    >
      {body}
    </a>
  ) : (
    <article className={featured ? 'public-dynamic-card sermon-card sermon-featured' : 'public-dynamic-card sermon-card'}>
      {body}
    </article>
  );
}

export function PublicSermonCards({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;

  const [latest, ...others] = items;

  return (
    <div className="sermon-list">
      <SermonCard item={latest} featured />
      {others.length > 0 && (
        <div className="public-dynamic-grid">
          {others.map(item => <SermonCard key={item.id} item={item} />)}
        </div>
      )}
      {items.length < 3 && <p className="coming-soon-note">More messages coming soon.</p>}
    </div>
  );
}

export function PublicGalleryGrid({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;

  return (
    <div className="public-gallery-grid">
      {items.map(item => (
        <figure key={item.id}>
          <img src={item.image_url} alt={item.alt_text || item.title} loading="lazy" />
          <figcaption>{item.title}</figcaption>
        </figure>
      ))}
    </div>
  );
}


export function PublicHistoryGallery({ items }: { items: ChurchContentItem[] }) {
  const historyItems = items.filter(
    item => String(item.category || '').trim().toLowerCase() === 'history'
  );

  return (
    <section className="history-section section-pad" id="history">
      <div className="section-heading centered">
        <div className="eyebrow"><span /> OUR JOURNEY OF FAITH <span /></div>
        <h2>Our History – <em>A Journey of Faith</em></h2>
        <p>Remembering the moments, milestones and people who have been part of the story of CCC New Glory International.</p>
      </div>
      {historyItems.length > 0 ? (
      <div className="history-gallery-grid">
        {historyItems.map(item => (
          <figure key={item.id}>
            <img src={item.image_url} alt={item.alt_text || item.title || 'CCC New Glory International historical photograph'} loading="lazy" />
            <figcaption>
              <strong>{item.title}</strong>
              {item.alt_text && <span>{item.alt_text}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
      ) : (
        <p className="history-empty">Historical photographs and milestones will be added here by the church.</p>
      )}
    </section>
  );
}
export function PublicProjects({ items = [] }: { items?: ChurchContentItem[] }) {
    useEffect(() => {
    void import('@google/model-viewer');
  }, []);
  return (
    <section className="projects-section section-pad" id="projects">
      <div className="section-heading centered">
        <div className="eyebrow"><span /> BUILDING OUR FUTURE <span /></div>
        <h2>Church <em>Projects</em></h2>
        <p>
          Discover the projects and developments shaping the future of
          CCC New Glory International.
        </p>
      </div>

      {items.length > 0 ? (
        <div className="projects-grid">
          {items.map(item => (
            <article className="project-card" key={item.id}>
              {item.model_url ? (
                 <model-viewer
                  className="project-model"
                  src={item.model_url}
                  alt={`${item.title} 3D architectural model`}
                  camera-controls
                  auto-rotate
                  shadow-intensity="1"
                  touch-action="pan-y"
                  loading="lazy"
                  interaction-prompt="auto"
                />
              ) : (
                <div className="project-image">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.title} loading="lazy" />
                  ) : (
                    <div className="project-placeholder">
                      3D MODEL COMING SOON
                    </div>
                  )}
                </div>
              )}

              <div className="project-card-content">
                <span className="project-status">{item.status || 'Planned'}</span>
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}

                <div className="project-progress">
                  <div className="project-progress-label">
                    <span>Project progress</span>
                    <strong>{Number(item.progress) || 0}%</strong>
                  </div>
                  <div className="project-progress-track">
                    <div
                      className="project-progress-fill"
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(item.progress) || 0))}%`
                      }}
                    />
                  </div>
                </div>

                {item.model_url && (
                  <p className="project-viewer-hint">
                    Drag to rotate · Scroll or pinch to zoom
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="projects-empty">
          Church projects and developments will be displayed here.
        </p>
      )}
    </section>
  );
}

const WEEKDAY_ORDER = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday'
];

function formatServiceTime(value?: string | null) {
  if (!value) return 'Time to be announced';

  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return value;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 23 || minutes > 59) return value;

  const suffix = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;

  return `${displayHour}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function PublicServiceCards({ items = [] }: { items?: ChurchContentItem[] }) {
  if (!items.length) return null;

  const sortedServices = [...items].sort((a, b) => {
    const dayA = WEEKDAY_ORDER.indexOf(String(a.day_of_week || '').toLowerCase());
    const dayB = WEEKDAY_ORDER.indexOf(String(b.day_of_week || '').toLowerCase());

    if (dayA !== dayB) return (dayA < 0 ? 99 : dayA) - (dayB < 0 ? 99 : dayB);

    return String(a.start_time || '').localeCompare(String(b.start_time || ''));
  });

  return (
    <div className="weekly-services-section">
      <div className="weekly-services-table-wrapper">
        <table className="weekly-services-table">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Service</th>
              <th scope="col">Time</th>
            </tr>
          </thead>
          <tbody>
            {sortedServices.map((item, index) => (
              <tr key={item.id || `${item.day_of_week}-${item.name}-${index}`}>
                <td>{item.day_of_week || 'Day to be announced'}</td>
                <td>
                  <strong>{item.name || 'Church Service'}</strong>
                  {item.description && <small className="service-description">{item.description}</small>}
                </td>
                <td>
                  {formatServiceTime(item.start_time)}
                  {item.end_time ? ` – ${formatServiceTime(item.end_time)}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PublicContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [statusType, setStatusType] = useState<'success' | 'error' | ''>('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('');
    setStatusType('');

    if (!name.trim() || !email.trim() || !message.trim()) {
      setStatus('Please enter your name, email address and message.');
      setStatusType('error');
      return;
    }

    const client = getSupabase();
    if (!client) {
      setStatus('We could not connect to the church message service. Please try again later.');
      setStatusType('error');
      return;
    }

    setBusy(true);

    try {
      const { error } = await client.from('contact_messages').insert({
        sender_name: name.trim(),
        email: email.trim(),
        subject: subject.trim() || 'Website enquiry',
        message: message.trim()
      });

      if (error) throw error;

      setStatus('Thank you. Your message has been sent to the church.');
      setStatusType('success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setStatus('Your message could not be sent right now. Please check your connection and try again.');
      setStatusType('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="public-contact-form section-pad">
      <div>
        <p className="admin-kicker">SEND US A MESSAGE</p>
        <h2>We would love to <em>hear from you.</em></h2>
        <p>Use this form to contact CCC New Glory International.</p>
      </div>

      <form onSubmit={submit}>
        <label>
          Your name
          <input required maxLength={100} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label>
          Email address
          <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label>
          Subject (optional)
          <input maxLength={160} value={subject} onChange={e => setSubject(e.target.value)} />
        </label>
        <label>
          Message
          <textarea required maxLength={5000} rows={4} value={message} onChange={e => setMessage(e.target.value)} />
        </label>

        <button className="btn btn-gold" disabled={busy}>
          {busy ? 'Sending…' : 'Send message'} <Send size={16} />
        </button>

        {status && (
          <p
            className={statusType === 'success' ? 'contact-status success' : 'contact-status error'}
            role={statusType === 'error' ? 'alert' : 'status'}
          >
            {status}
          </p>
        )}
      </form>
    </section>
  );
}

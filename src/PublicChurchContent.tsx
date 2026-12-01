import { useEffect, useState, type FormEvent } from 'react';
import { getSupabase } from './lib/supabase';
import { CalendarDays, Play, Send } from 'lucide-react';

export type ChurchContentItem = Record<string, any>;

export function usePublicChurchData() {
  const [events, setEvents] = useState<ChurchContentItem[]>([]);
  const [sermons, setSermons] = useState<ChurchContentItem[]>([]);
  const [photos, setPhotos] = useState<ChurchContentItem[]>([]);
  const [announcements, setAnnouncements] = useState<ChurchContentItem[]>([]);
  const [services, setServices] = useState<ChurchContentItem[]>([]);
  const [live, setLive] = useState<ChurchContentItem | null>(null);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let mounted = true;
    const load = async () => {
      const [e, s, g, a, sv, l] = await Promise.all([
        client.from('events').select('*').eq('is_published', true).order('event_date', { ascending: true }).limit(6),
        client.from('sermons').select('*').eq('is_published', true).order('sermon_date', { ascending: false }).limit(6),
        client.from('gallery_images').select('*').eq('is_published', true).order('created_at', { ascending: false }).limit(12),
        client.from('announcements').select('*').eq('is_published', true).order('created_at', { ascending: false }).limit(5),
        client.from('service_schedules').select('*').eq('is_published', true).order('day_of_week').limit(10),
        client.from('livestream_information').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle()
      ]);
      if (!mounted) return;
      setEvents(e.data || []);
      setSermons(s.data || []);
      setPhotos(g.data || []);
      setAnnouncements(a.data || []);
      setServices(sv.data || []);
      setLive(l.data);
    };
    void load();
    const channel = client.channel('church-public-content')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => void load())
      .subscribe();
    return () => {
      mounted = false;
      void client.removeChannel(channel);
    };
  }, []);

  return { events, sermons, photos, announcements, services, live };
}

export function PublicAnnouncements({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;
  return (
    <section className="public-announcements" aria-label="Church announcements">
      <div><strong>CHURCH ANNOUNCEMENTS</strong></div>
      {items.map(item => <article key={item.id}><b>{item.title}</b><span>{item.body}</span></article>)}
    </section>
  );
}

export function PublicEventCards({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;
  return <div className="public-dynamic-grid">{items.map(item => (
    <article className="public-dynamic-card" key={item.id}>
      {item.flyer_url && <img src={item.flyer_url} alt={item.title} />}
      <small><CalendarDays size={13} /> {item.event_date ? new Date(item.event_date).toLocaleString() : ''}</small>
      <h3>{item.title}</h3><p>{item.description}</p>
    </article>
  ))}</div>;
}

export function PublicSermonCards({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;
  return <div className="public-dynamic-grid">{items.map(item => (
    <article className="public-dynamic-card" key={item.id}>
      {item.thumbnail_url && <img src={item.thumbnail_url} alt={item.title} />}
      <small>SERMON · {item.preacher || 'CCC New Glory'}</small>
      <h3>{item.title}</h3><p>{item.description}</p>
      {item.youtube_url && <a href={item.youtube_url} target="_blank" rel="noreferrer"><Play size={14} /> Watch message</a>}
    </article>
  ))}</div>;
}

export function PublicGalleryGrid({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;
  return <div className="public-gallery-grid">{items.map(item => (
    <figure key={item.id}><img src={item.image_url} alt={item.alt_text || item.title} /><figcaption>{item.title}</figcaption></figure>
  ))}</div>;
}

export function PublicServiceCards({ items }: { items: ChurchContentItem[] }) {
  if (!items.length) return null;
  return <div className="public-dynamic-grid">{items.map(item => (
    <article className="public-dynamic-card" key={item.id}>
      <small>{item.day_of_week} · {item.start_time || ''}{item.end_time ? ' – ' + item.end_time : ''}</small>
      <h3>{item.name}</h3><p>{item.description}</p>
    </article>
  ))}</div>;
}

export function PublicContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const client = getSupabase();
    if (!client) {
      setStatus('The church contact form is being connected. Please try again later.');
      return;
    }
    setBusy(true);
    const { error } = await client.from('contact_messages').insert({ sender_name: name, email, subject, message });
    setBusy(false);
    if (error) setStatus('Your message could not be sent right now. Please try again later.');
    else {
      setStatus('Thank you. Your message has been sent to the church.');
      setName(''); setEmail(''); setSubject(''); setMessage('');
    }
  };

  return (
    <section className="public-contact-form section-pad">
      <div><p className="admin-kicker">SEND US A MESSAGE</p><h2>We would love to <em>hear from you.</em></h2><p>Use this form to contact CCC New Glory International.</p></div>
      <form onSubmit={submit}>
        <label>Your name<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Email address<input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Subject<input required maxLength={160} value={subject} onChange={e => setSubject(e.target.value)} /></label>
        <label>Message<textarea required maxLength={5000} rows={4} value={message} onChange={e => setMessage(e.target.value)} /></label>
        <button className="btn btn-gold" disabled={busy}>{busy ? 'Sending…' : 'Send message'} <Send size={16} /></button>
        {status && <p role="status">{status}</p>}
      </form>
    </section>
  );
}

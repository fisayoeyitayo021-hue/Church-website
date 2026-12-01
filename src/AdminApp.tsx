import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity, ArrowLeft, Bell, BookOpen, CalendarDays, Camera, Check, ChevronDown,
  Church, CircleUserRound, ClipboardList, FileImage, Globe2, ImagePlus, LayoutDashboard,
  LogOut, Mail, Menu, MessageSquare, Pencil, Plus, Radio, Save, Search, Settings,
  ShieldCheck, Trash2, Upload, Users, X
} from 'lucide-react';
import { getSupabase, readSupabaseConfig, saveSupabaseConfig, clearSupabaseConfig, MEDIA_BUCKET } from './lib/supabase';
import './admin.css';

type ModuleKey = 'events' | 'sermons' | 'gallery' | 'announcements' | 'service_schedules' | 'livestream_information' | 'church_information' | 'shepherd_information' | 'contact_messages';
type RowData = Record<string, unknown> & { id: string };
type Field = { name: string; label: string; type?: string; required?: boolean; options?: string[]; placeholder?: string };

const modules: Record<ModuleKey, { label: string; singular: string; table: string; icon: typeof CalendarDays; fields: Field[]; publish?: boolean; image?: string }> = {
  events: { label: 'Events', singular: 'Event', table: 'events', icon: CalendarDays, publish: true, image: 'flyer_url', fields: [
    { name: 'title', label: 'Event title', required: true }, { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'event_date', label: 'Event date', type: 'datetime-local', required: true }, { name: 'venue', label: 'Venue' },
    { name: 'flyer_url', label: 'Event flyer URL' }, { name: 'is_published', label: 'Publish now', type: 'checkbox' }
  ]},
  sermons: { label: 'Sermons', singular: 'Sermon', table: 'sermons', icon: BookOpen, publish: true, image: 'thumbnail_url', fields: [
    { name: 'title', label: 'Sermon title', required: true }, { name: 'preacher', label: 'Preacher' },
    { name: 'description', label: 'Description', type: 'textarea' }, { name: 'youtube_url', label: 'YouTube URL' },
    { name: 'thumbnail_url', label: 'Thumbnail URL' }, { name: 'sermon_date', label: 'Sermon date', type: 'date' },
    { name: 'is_published', label: 'Publish now', type: 'checkbox' }
  ]},
  gallery: { label: 'Gallery', singular: 'Photo', table: 'gallery_images', icon: Camera, publish: true, image: 'image_url', fields: [
    { name: 'title', label: 'Image title', required: true }, { name: 'category', label: 'Category', options: ['Worship', 'Thanksgiving', 'Revival', 'Events', 'Community', 'Other'] },
    { name: 'image_url', label: 'Image URL', required: true }, { name: 'alt_text', label: 'Alternative text' },
    { name: 'is_published', label: 'Publish now', type: 'checkbox' }
  ]},
  announcements: { label: 'Announcements', singular: 'Announcement', table: 'announcements', icon: Bell, publish: true, fields: [
    { name: 'title', label: 'Announcement title', required: true }, { name: 'body', label: 'Announcement', type: 'textarea', required: true },
    { name: 'is_important', label: 'Mark as important', type: 'checkbox' }, { name: 'is_published', label: 'Publish now', type: 'checkbox' },
    { name: 'expires_at', label: 'Expiry date', type: 'date' }
  ]},
  service_schedules: { label: 'Service schedules', singular: 'Service', table: 'service_schedules', icon: Church, publish: true, fields: [
    { name: 'name', label: 'Service name', required: true }, { name: 'day_of_week', label: 'Day', options: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] },
    { name: 'start_time', label: 'Start time', type: 'time' }, { name: 'end_time', label: 'End time', type: 'time' },
    { name: 'description', label: 'Description', type: 'textarea' }, { name: 'is_published', label: 'Show on website', type: 'checkbox' }
  ]},
  livestream_information: { label: 'Livestream', singular: 'Livestream setting', table: 'livestream_information', icon: Radio, fields: [
    { name: 'title', label: 'Broadcast title', required: true }, { name: 'youtube_url', label: 'YouTube livestream URL' },
    { name: 'status', label: 'Status', options: ['OFFLINE','LIVE','UPCOMING'] }, { name: 'starts_at', label: 'Broadcast start', type: 'datetime-local' },
    { name: 'description', label: 'Broadcast information', type: 'textarea' }
  ]},
  church_information: { label: 'Church information', singular: 'Church profile', table: 'church_information', icon: Globe2, fields: [
    { name: 'church_name', label: 'Church name', required: true }, { name: 'address', label: 'Address' },
    { name: 'description', label: 'Description', type: 'textarea' }, { name: 'phone', label: 'Phone' },
    { name: 'whatsapp', label: 'WhatsApp' }, { name: 'email', label: 'Email' }, { name: 'facebook_url', label: 'Facebook URL' },
    { name: 'instagram_url', label: 'Instagram URL' }, { name: 'youtube_url', label: 'YouTube URL' }, { name: 'logo_url', label: 'Church logo URL' }
  ]},
  shepherd_information: { label: 'Shepherd profile', singular: 'Shepherd profile', table: 'shepherd_information', icon: Users, fields: [
    { name: 'name', label: 'Shepherd name', required: true }, { name: 'title', label: 'Title' },
    { name: 'biography', label: 'Biography', type: 'textarea' }, { name: 'ministry_information', label: 'Ministry information', type: 'textarea' },
    { name: 'photo_url', label: 'Profile photograph URL' }
  ]},
  contact_messages: { label: 'Contact messages', singular: 'Message', table: 'contact_messages', icon: MessageSquare, fields: [] }
};

const navGroups: { heading: string; keys: ModuleKey[] }[] = [
  { heading: 'CONTENT', keys: ['events','sermons','gallery','announcements'] },
  { heading: 'CHURCH', keys: ['service_schedules','livestream_information','church_information','shepherd_information'] },
  { heading: 'INBOX', keys: ['contact_messages'] }
];

function ConfigScreen({ onSaved }: { onSaved: () => void }) {
  const [url, setUrl] = useState(readSupabaseConfig()?.url || '');
  const [anonKey, setAnonKey] = useState(readSupabaseConfig()?.anonKey || '');
  const [error, setError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url.trim())) return setError('Enter your Supabase Project URL, for example https://your-project.supabase.co');
    if (anonKey.trim().length < 20) return setError('Enter the Supabase anon / publishable key from your project settings.');
    saveSupabaseConfig({ url: url.trim().replace(/\/$/, ''), anonKey: anonKey.trim() });
    onSaved();
  };
  return <div className="admin-gate"><div className="gate-card"><div className="gate-emblem"><Church/></div><p className="admin-kicker">CCC NEW GLORY INTERNATIONAL</p><h1>Connect your <em>Supabase</em> project</h1><p className="gate-copy">Add the public project URL and anon/publishable key. These are browser-safe credentials; never enter a service-role key here.</p>
    <form onSubmit={submit} className="admin-form">
      <label>Supabase Project URL<input type="url" required value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://your-project.supabase.co"/></label>
      <label>Anon / publishable key<textarea required rows={3} value={anonKey} onChange={e=>setAnonKey(e.target.value)} placeholder="Paste your Supabase anon or publishable key"/></label>
      {error && <p className="form-error">{error}</p>}
      <button className="admin-primary" type="submit"><ShieldCheck size={16}/> Save connection</button>
    </form>
    <p className="gate-foot">The public key is stored in this browser. Access to church records is still controlled by Supabase authentication and Row Level Security.</p>
  </div></div>;
}

function LoginScreen({ onLogin, onSetup }: { onLogin: () => void; onSetup: () => void }) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const submit=async(e:FormEvent)=>{
    e.preventDefault();setBusy(true);setError('');
    const supabase=getSupabase();
    if(!supabase){setBusy(false);onSetup();return;}
    const {error:loginError}=await supabase.auth.signInWithPassword({email,password});
    if(loginError){setError(loginError.message);setBusy(false);return;}
    onLogin();
  };
  return <div className="admin-gate"><div className="gate-card"><div className="gate-emblem"><ShieldCheck/></div><p className="admin-kicker">CCC NEW GLORY INTERNATIONAL</p><h1>Administrator <em>sign in</em></h1><p className="gate-copy">Sign in with an administrator account created by the church owner in Supabase Authentication.</p>
    <form onSubmit={submit} className="admin-form"><label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@example.com"/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>
      {error&&<p className="form-error">{error}</p>}<button className="admin-primary" type="submit" disabled={busy}>{busy?'Signing in…':'Sign in securely'}</button></form>
    <button className="admin-text-button" onClick={onSetup}>Change Supabase connection</button><p className="gate-foot">Administrator accounts are provisioned privately. Public registration is disabled.</p>
  </div></div>;
}

function AdminApp() {
  const [connected,setConnected]=useState(!!readSupabaseConfig());
  const [user,setUser]=useState<{id:string;email?:string}|null>(null);
  const [active,setActive]=useState<ModuleKey|'overview'>('overview');
  const [rows,setRows]=useState<RowData[]>([]);
  const [counts,setCounts]=useState<Record<string,number>>({});
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [editing,setEditing]=useState<RowData|null>(null);
  const [form,setForm]=useState<Record<string,unknown>>({});
  const [search,setSearch]=useState('');
  const [mobileNav,setMobileNav]=useState(false);
  const [messagesUnread,setMessagesUnread]=useState(0);
  const [recentActivities,setRecentActivities]=useState<Array<Record<string,unknown>>>([]);

  const verifyUser=useCallback(async()=>{
    const supabase=getSupabase();
    if(!supabase){setUser(null);return;}
    const {data:{user:authUser}}=await supabase.auth.getUser();
    if(!authUser){setUser(null);return;}
    const {data:admin,error:adminError}=await supabase.from('administrators').select('user_id,role,is_active').eq('user_id',authUser.id).eq('is_active',true).maybeSingle();
    if(adminError||!admin){await supabase.auth.signOut();setUser(null);setError('This account is not authorized as a church administrator.');return;}
    setUser({id:authUser.id,email:authUser.email});
  },[]);

  useEffect(()=>{if(connected)void verifyUser();},[connected,verifyUser]);

  const loadOverview=useCallback(async()=>{
    const supabase=getSupabase();if(!supabase)return;
    setLoading(true);setError('');
    const keys:ModuleKey[]=['events','sermons','gallery','announcements'];
    const results=await Promise.all(keys.map(key=>supabase.from(modules[key].table).select('id',{count:'exact',head:true})));
    const next:Record<string,number>={};
    keys.forEach((key,index)=>{next[key]=results[index].count||0;});
    const inbox=await supabase.from('contact_messages').select('id',{count:'exact',head:true}).eq('is_read',false);
    const activity=await supabase.from('activity_logs').select('id,action,table_name,created_at').order('created_at',{ascending:false}).limit(8);
    setRecentActivities(activity.data||[]);
    setMessagesUnread(inbox.count||0);setCounts(next);setLoading(false);
  },[]);

  const loadRows=useCallback(async(key:ModuleKey)=>{
    const supabase=getSupabase();if(!supabase)return;
    setLoading(true);setError('');
    let query=supabase.from(modules[key].table).select('*').order('created_at',{ascending:false}).limit(100);
    if(key!=='contact_messages'&&modules[key].publish)query=query.order('is_published',{ascending:false});
    const {data,error:queryError}=await query;
    if(queryError)setError(queryError.message);
    setRows((data||[]) as RowData[]);setLoading(false);
  },[]);

  useEffect(()=>{if(!user)return;if(active==='overview')void loadOverview();else void loadRows(active);},[user,active,loadOverview,loadRows]);

  const startCreate=()=>{setEditing({id:''});setForm(active==='announcements'?{is_published:false,is_important:false}:active==='events'||active==='sermons'||active==='gallery'||active==='service_schedules'?{is_published:false}:active==='livestream_information'?{status:'OFFLINE'}:{});};
  const startEdit=(row:RowData)=>{setEditing(row);const copy={...row};delete copy.id;delete copy.created_at;delete copy.updated_at;delete copy.created_by;setForm(copy);};

  const uploadImage=async(file:File,field:string)=>{
    const supabase=getSupabase();if(!supabase)throw new Error('Supabase is not connected.');
    if(!file.type.startsWith('image/'))throw new Error('Please choose an image file.');
    if(file.size>8*1024*1024)throw new Error('Images must be 8 MB or smaller.');
    const safeName=file.name.toLowerCase().replace(/[^a-z0-9.-]+/g,'-');
    const path=field+'/'+Date.now()+'-'+safeName;
    const {error:uploadError}=await supabase.storage.from(MEDIA_BUCKET).upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError)throw uploadError;
    const {data}=supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
    setForm(old=>({...old,[field]:data.publicUrl}));
  };

  const saveRecord=async(e:FormEvent)=>{
    e.preventDefault();const supabase=getSupabase();if(!supabase||!editing)return;
    setLoading(true);setError('');setNotice('');
    const payload={...form};
    Object.keys(payload).forEach(key=>{if(payload[key]===''||payload[key]===undefined)delete payload[key];});
    if(active==='events'||active==='sermons'||active==='gallery'||active==='announcements'||active==='service_schedules')payload.created_by=user?.id;
    const table=modules[active as ModuleKey]?.table;
    const result=editing.id
      ? await supabase.from(table).update(payload).eq('id',editing.id).select().single()
      : await supabase.from(table).insert(payload).select().single();
    if(result.error){setError(result.error.message);setLoading(false);return;}
    setNotice('Changes saved successfully.');setEditing(null);setLoading(false);
    if(active==='overview')void loadOverview();else void loadRows(active as ModuleKey);
  };

  const deleteRecord=async(row:RowData)=>{
    if(!window.confirm('Delete this record permanently? This action cannot be undone.'))return;
    const supabase=getSupabase();if(!supabase)return;
    const {error:deleteError}=await supabase.from(modules[active as ModuleKey].table).delete().eq('id',row.id);
    if(deleteError)setError(deleteError.message);else{setNotice('Record deleted.');void loadRows(active as ModuleKey);}
  };

  const signOut=async()=>{await getSupabase()?.auth.signOut();setUser(null);setActive('overview');};
  const markRead=async(row:RowData)=>{const supabase=getSupabase();if(!supabase)return;const {error:e}=await supabase.from('contact_messages').update({is_read:true}).eq('id',row.id);if(e)setError(e.message);else void loadRows('contact_messages');};

  if(!connected)return <ConfigScreen onSaved={()=>{setConnected(true);setError('');}}/>;
  if(!user)return <LoginScreen onLogin={()=>void verifyUser()} onSetup={()=>{clearSupabaseConfig();setConnected(false);}}/>;

  const filtered=rows.filter(row=>JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
  const current=active==='overview'?null:modules[active];
  const sidebar=<><div className="admin-brand"><span className="admin-brand-mark">NG</span><div><strong>NEW GLORY</strong><small>CHURCH ADMIN</small></div></div><div className="admin-nav-scroll"><button className={active==='overview'?'admin-nav-item selected':'admin-nav-item'} onClick={()=>{setActive('overview');setMobileNav(false);}}><LayoutDashboard size={17}/> Overview</button>{navGroups.map(group=><div className="admin-nav-group" key={group.heading}><span>{group.heading}</span>{group.keys.map(key=>{const Icon=modules[key].icon;return <button key={key} className={active===key?'admin-nav-item selected':'admin-nav-item'} onClick={()=>{setActive(key);setEditing(null);setMobileNav(false);}}><Icon size={17}/>{modules[key].label}{key==='contact_messages'&&messagesUnread>0&&<b>{messagesUnread}</b>}</button>;})}</div>)}</div><div className="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer"><Globe2 size={16}/> View website</a><button onClick={signOut}><LogOut size={16}/> Sign out</button></div></>;

  return <div className="admin-layout"><aside className={mobileNav?'admin-sidebar mobile-open':'admin-sidebar'}>{sidebar}</aside>{mobileNav&&<button className="admin-mobile-scrim" onClick={()=>setMobileNav(false)} aria-label="Close menu"/>}
    <div className="admin-main"><header className="admin-topbar"><button className="admin-menu-toggle" onClick={()=>setMobileNav(!mobileNav)}><Menu/></button><div><span className="admin-breadcrumb">CCC NEW GLORY /</span><strong>{active==='overview'?'OVERVIEW':modules[active].label.toUpperCase()}</strong></div><div className="admin-user"><span className="admin-user-avatar"><CircleUserRound/></span><span>{user.email}</span><button onClick={signOut} title="Sign out"><LogOut size={17}/></button></div></header>
      <div className="admin-content">
        {error&&<div className="admin-alert error">{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
        {notice&&<div className="admin-alert success"><Check size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
        {active==='overview'?<><div className="admin-page-heading"><div><p className="admin-kicker">WELCOME BACK</p><h1>Church <em>overview</em></h1><p>Manage your church website from one place.</p></div><span className="admin-date"><Activity size={16}/> Live database connection</span></div>
          <div className="admin-stat-grid">{(['events','sermons','gallery','announcements'] as ModuleKey[]).map(key=>{const Icon=modules[key].icon;return <button className="admin-stat-card" key={key} onClick={()=>setActive(key)}><span><Icon/></span><small>TOTAL {modules[key].label.toUpperCase()}</small><strong>{loading?'—':counts[key]??0}</strong><i>Manage {modules[key].label.toLowerCase()} →</i></button>;})}</div>
          <div className="admin-overview-grid"><section className="admin-panel"><div className="admin-panel-head"><div><p className="admin-kicker">QUICK ACCESS</p><h2>Content management</h2></div><ClipboardList/></div><div className="admin-quick-grid">{(['events','sermons','gallery','announcements','service_schedules','livestream_information','church_information','shepherd_information'] as ModuleKey[]).map(key=>{const Icon=modules[key].icon;return <button key={key} onClick={()=>setActive(key)}><Icon/><span>{modules[key].label}</span></button>;})}</div></section><section className="admin-panel"><div className="admin-panel-head"><div><p className="admin-kicker">INBOX</p><h2>Contact messages</h2></div><MessageSquare/></div><div className="admin-inbox-count"><strong>{messagesUnread}</strong><span>unread messages</span></div><button className="admin-secondary" onClick={()=>setActive('contact_messages')}>Open inbox <ArrowLeft size={15}/></button><div className="admin-activity-list">{recentActivities.length===0?<p className="admin-muted">No activity recorded yet. Administrator changes will appear here.</p>:recentActivities.map(item=><div key={String(item.id)}><span><Activity size={13}/></span><p><strong>{String(item.action).toUpperCase()}</strong> {String(item.table_name).replaceAll('_',' ')}<small>{new Date(String(item.created_at)).toLocaleString()}</small></p></div>)}</div></section></div>
        </>:<section className="admin-panel admin-module-panel"><div className="admin-module-heading"><div><p className="admin-kicker">MANAGE WEBSITE CONTENT</p><h1>{current?.label}</h1><p>{active==='contact_messages'?'Read and manage messages submitted through the church website.':'Create, edit, publish and maintain your church website content.'}</p></div>{active!=='contact_messages'&&<button className="admin-primary" onClick={startCreate}><Plus size={17}/> Add {current?.singular}</button>}</div>
          <div className="admin-table-tools"><div className="admin-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search records…"/></div><span>{filtered.length} record{filtered.length===1?'':'s'}</span></div>
          {loading?<div className="admin-empty">Loading records…</div>:filtered.length===0?<div className="admin-empty"><FileImage/><strong>No records yet</strong><span>New items added here will be saved in your Supabase database.</span></div>:<div className="admin-record-list">{filtered.map(row=><article className="admin-record" key={row.id}><div className="admin-record-main">{typeof row[ current?.image||''] ==='string'&&<img src={String(row[current?.image||''])} alt="" /> }<div><strong>{String(row.title||row.name||row.church_name||row.subject||row.sender_name||'Untitled record')}</strong><span>{active==='contact_messages'?String(row.email||'')+' · '+String(row.created_at||''):String(row.description||row.body||row.day_of_week||row.status||row.role||'')}</span>{active==='contact_messages'&&<p>{String(row.message||'')}</p>}</div></div><div className="admin-record-actions">{active==='contact_messages'?<><span className={row.is_read?'admin-state':'admin-state unread'}>{row.is_read?'READ':'UNREAD'}</span>{!row.is_read&&<button title="Mark as read" onClick={()=>void markRead(row)}><Check/></button>}<button className="danger" title="Delete message" onClick={()=>void deleteRecord(row)}><Trash2/></button></>:<><span className={row.is_published?'admin-state live':'admin-state'}>{row.is_published?'PUBLISHED':row.status?String(row.status):'DRAFT'}</span><button title="Edit" onClick={()=>startEdit(row)}><Pencil/></button><button className="danger" title="Delete" onClick={()=>void deleteRecord(row)}><Trash2/></button></>}</div></article>)}</div>}
        </section>}
      </div>
    </div>
    {editing&&active!=='overview'&&<div className="admin-modal-backdrop" onClick={()=>setEditing(null)}><div className="admin-modal" onClick={e=>e.stopPropagation()}><div className="admin-modal-head"><div><p className="admin-kicker">{editing.id?'UPDATE':'CREATE'} CONTENT</p><h2>{editing.id?'Edit':'Add'} {current?.singular}</h2></div><button onClick={()=>setEditing(null)}><X/></button></div><form className="admin-form admin-record-form" onSubmit={saveRecord}><div className="admin-fields-grid">{(current?.fields||[]).map(field=><label className={field.type==='textarea'?'field-wide':''} key={field.name}>{field.label}{field.type==='textarea'?<textarea required={field.required} rows={4} value={String(form[field.name]??'')} onChange={e=>setForm(old=>({...old,[field.name]:e.target.value}))}/>:field.type==='checkbox'?<span className="admin-checkbox"><input type="checkbox" checked={Boolean(form[field.name])} onChange={e=>setForm(old=>({...old,[field.name]:e.target.checked}))}/> Enabled</span>:field.options?<select required={field.required} value={String(form[field.name]??'')} onChange={e=>setForm(old=>({...old,[field.name]:e.target.value}))}><option value="">Select…</option>{field.options.map(option=><option key={option}>{option}</option>)}</select>:<input required={field.required} type={field.type||'text'} value={String(form[field.name]??'')} onChange={e=>setForm(old=>({...old,[field.name]:e.target.value}))} placeholder={field.placeholder}/>}</label>)}
          {current?.image&&<label className="field-wide">Upload image / flyer<input type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];if(file)void uploadImage(file,current.image!).catch(err=>setError(err.message));}}/><small>Up to 8 MB. Uploaded to Supabase Storage bucket “{MEDIA_BUCKET}”.</small>{form[current.image]&&<img className="admin-upload-preview" src={String(form[current.image])} alt="Upload preview"/>}</label>}
        </div><div className="admin-modal-actions"><button type="button" className="admin-secondary" onClick={()=>setEditing(null)}>Cancel</button><button className="admin-primary" disabled={loading}><Save size={16}/>{loading?'Saving…':'Save changes'}</button></div></form></div></div>}
  </div>;
}

export default AdminApp;

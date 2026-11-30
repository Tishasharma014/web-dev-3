import React, { useEffect, useMemo, useState } from 'react';
import { api } from './api';

const categories = ['All categories','Books','Notes','Electronics','Stationery','Hostel','Other'];
const conditions = ['New','Like New','Good','Fair'];
const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('campusswap_user') || 'null'); } catch { return null; }
  });
  const [page, setPage] = useState('browse');
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const emptyForm = { title:'', description:'', category:'Books', price:'', condition:'Good', image_url:'' };
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [auth, setAuth] = useState({ name:'', email:'', password:'' });
  const [mode, setMode] = useState('login');
  const [mine, setMine] = useState([]);
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [requestMessage, setRequestMessage] = useState({});
  const [users, setUsers] = useState([]);
  const [adminListings, setAdminListings] = useState([]);

  const flash = (message, isError = false) => {
    setNotice(isError ? '' : message);
    setError(isError ? message : '');
    window.setTimeout(() => { setNotice(''); setError(''); }, 4500);
  };

  async function loadListings() {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All categories') params.set('category', category);
      const data = await api(`/listings?${params.toString()}`);
      setListings(data.data.listings);
    } catch (e) { flash(e.message, true); }
  }

  async function loadPrivate() {
    if (!user) return;
    try {
      const [all, s, r] = await Promise.all([
        api('/listings'),
        api('/requests/sent'),
        api('/requests/received')
      ]);
      setMine(all.data.listings.filter(x => x.user_id === user.id));
      setSent(s.data.requests);
      setReceived(r.data.requests);
      if (user.role === 'admin') {
        const [u, l] = await Promise.all([api('/admin/users'), api('/admin/listings')]);
        setUsers(u.data.users);
        setAdminListings(l.data.listings);
      }
    } catch (e) { flash(e.message, true); }
  }

  useEffect(() => { loadListings(); }, [search, category]);
  useEffect(() => { loadPrivate(); }, [user]);

  function saveSession(data) {
    localStorage.setItem('campusswap_token', data.token);
    localStorage.setItem('campusswap_user', JSON.stringify(data.user));
    setUser(data.user);
    setPage('browse');
    flash('Welcome to CampusSwap!');
  }

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login'
        ? { email: auth.email, password: auth.password }
        : auth;
      const result = await api(endpoint, { method:'POST', body:JSON.stringify(payload) });
      saveSession(result.data);
    } catch (e) { flash(e.message, true); }
    finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem('campusswap_token');
    localStorage.removeItem('campusswap_user');
    setUser(null); setPage('browse'); flash('You have been logged out.');
  }

  async function createListing(e) {
    e.preventDefault(); setBusy(true);
    try {
      const wasEditing = Boolean(editingId);
      const endpoint = wasEditing ? `/listings/${editingId}` : '/listings';
      await api(endpoint, { method: wasEditing ? 'PUT' : 'POST', body:JSON.stringify({ ...form, price:Number(form.price || 0) }) });
      setForm(emptyForm); setEditingId(null);
      flash(wasEditing ? 'Your listing was updated.' : 'Your listing is live.');
      setPage('my-listings'); await loadPrivate(); await loadListings();
    } catch (e) { flash(e.message, true); }
    finally { setBusy(false); }
  }

  function editListing(item) {
    setEditingId(item.id);
    setForm({ title:item.title, description:item.description, category:item.category, price:String(item.price), condition:item.condition, image_url:item.image_url || '' });
    setPage('sell');
    window.scrollTo({ top:0, behavior:'smooth' });
  }

  async function removeListing(id) {
    if (!window.confirm('Remove this listing?')) return;
    try { await api(`/listings/${id}`, { method:'DELETE' }); flash('Listing removed.'); await loadPrivate(); await loadListings(); }
    catch (e) { flash(e.message, true); }
  }

  async function sendRequest(listingId) {
    if (!user) { setPage('account'); flash('Please log in to send a request.', true); return; }
    const message = requestMessage[listingId] || 'Hi! I am interested in this item. Are you open to an exchange?';
    try {
      await api('/requests', { method:'POST', body:JSON.stringify({ listing_id:listingId, message }) });
      flash('Exchange request sent.');
      setRequestMessage(old => ({ ...old, [listingId]:'' }));
      await loadPrivate();
    } catch (e) { flash(e.message, true); }
  }

  async function respondToRequest(id, status) {
    try {
      await api(`/requests/${id}/status`, { method:'PATCH', body:JSON.stringify({ status }) });
      flash(`Request ${status}.`); await loadPrivate();
    } catch (e) { flash(e.message, true); }
  }

  async function toggleUser(id, active) {
    try {
      await api(`/admin/users/${id}/status`, { method:'PATCH', body:JSON.stringify({ is_active:!active }) });
      flash('User status updated.'); await loadPrivate();
    } catch (e) { flash(e.message, true); }
  }

  async function adminRemove(id) {
    try {
      await api(`/admin/listings/${id}`, { method:'DELETE' });
      flash('Listing moderated.'); await loadPrivate(); await loadListings();
    } catch (e) { flash(e.message, true); }
  }

  const nav = [
    ['browse','Explore'],
    ...(user ? [['sell','Create listing'],['my-listings','My listings'],['requests','Requests']] : []),
    ...(user?.role === 'admin' ? [['admin','Admin']] : []),
    ...(!user ? [['account','Login / Register']] : [])
  ];

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={() => setPage('browse')} aria-label="CampusSwap home">
        <span className="brand-mark">CS</span><span>Campus<span className="brand-accent">Swap</span><small>THE STUDENT EXCHANGE</small></span>
      </button>
      <nav>{nav.map(([key,label]) => <button key={key} className={page===key?'nav-link active':'nav-link'} onClick={() => setPage(key)}>{label}</button>)}</nav>
      <div className="user-area">{user ? <><span className="user-name">{user.name}</span><button className="btn btn-quiet btn-small" onClick={logout}>Log out</button></> : <button className="btn btn-primary btn-small" onClick={() => setPage('account')}>Get started</button>}</div>
    </header>

    <main>
      {(notice || error) && <div className={error?'toast error':'toast'}>{error || notice}</div>}
      {page === 'browse' && <>
        <section className="hero">
          <div className="hero-copy"><span className="eyebrow">BUY LESS. SHARE MORE.</span><h1>Good finds.<br/><em>Great campus</em> stories.</h1><p>Find affordable essentials, pass on what you no longer need, and keep useful things moving around campus.</p>
            <button className="btn btn-light" onClick={() => user ? setPage('sell') : setPage('account')}>＋ List an item</button>
          </div>
          <div className="hero-art"><div className="art-circle"></div><div className="book book-one">DESIGN<br/>THINKING</div><div className="book book-two">CAMPUS<br/>NOTES</div><div className="plant">✳</div><div className="art-caption">A smarter student marketplace ↗</div></div>
        </section>
        <section className="section-heading"><div><span className="eyebrow">THE MARKETPLACE</span><h2>Explore what's around</h2><p>Student-listed essentials, ready for a new home.</p></div><span className="count-pill">{listings.length} listings</span></section>
        <div className="filters"><div className="search-box"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search books, gadgets, notes..." /></div>
          <select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select>
        </div>
        {listings.length ? <div className="listing-grid">{listings.map(item=><article className="listing-card" key={item.id}>
          <div className="listing-visual">{item.image_url ? <img className="listing-image" src={item.image_url} alt={item.title} loading="lazy" onError={e=>{e.currentTarget.style.display="none";}}/> : null}<span className="category-tag">{item.category}</span><span className="visual-symbol">{({Books:'▤',Notes:'✎',Electronics:'⌁',Stationery:'✦',Hostel:'⌂',Other:'◈'})[item.category] || '◈'}</span></div>
          <div className="listing-info"><div className="listing-meta"><span>{item.condition}</span><span>·</span><span>By {item.owner_name}</span></div><h3>{item.title}</h3><p>{item.description}</p><div className="card-bottom"><strong>{money(item.price)}</strong>{user?.id !== item.user_id ? <button className="text-action" onClick={()=>document.getElementById(`request-${item.id}`)?.scrollIntoView({behavior:'smooth',block:'center'})}>Request ↗</button> : <span className="own-label">Your listing</span>}</div>
            {user?.id !== item.user_id && <div className="request-inline" id={`request-${item.id}`}><input aria-label="Message to owner" value={requestMessage[item.id] || ''} onChange={e=>setRequestMessage(old=>({...old,[item.id]:e.target.value}))} placeholder="Add a short exchange message..." /><button onClick={()=>sendRequest(item.id)}>Send</button></div>}
          </div>
        </article>)}</div> : <div className="empty-state"><div>⌕</div><h3>No listings found</h3><p>Try a different search or category. You can be the first to add something.</p></div>}
      </>}

      {page === 'account' && <section className="auth-layout"><div className="auth-aside"><span className="eyebrow">YOUR CAMPUS, CONNECTED</span><h2>Pass it on.<br/><em>Pay it forward.</em></h2><p>One student's unused item can be another student's perfect find.</p></div><form className="panel auth-panel" onSubmit={submitAuth}><span className="eyebrow">WELCOME TO CAMPUSSWAP</span><h2>{mode==='login'?'Good to see you.':'Create your account.'}</h2><p className="muted">{mode==='login'?'Sign in to manage your listings and requests.':'Join your student community.'}</p>
        {mode==='register' && <label>Full name<input required minLength="2" value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="Your name"/></label>}
        <label>Email address<input required type="email" value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@college.edu"/></label>
        <label>Password<input required minLength="8" type="password" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="At least 8 characters"/></label>
        <button className="btn btn-primary full" disabled={busy}>{busy?'Please wait...':mode==='login'?'Sign in':'Create account'}</button>
        <p className="switch-auth">{mode==='login'?"New to CampusSwap?":"Already have an account?"} <button type="button" onClick={()=>setMode(mode==='login'?'register':'login')}>{mode==='login'?'Create an account':'Sign in'}</button></p>
      </form></section>}

      {page === 'sell' && <section className="content-wrap"><div className="section-heading"><div><span className="eyebrow">GIVE IT A NEW HOME</span><h2>{editingId ? 'Edit your listing' : 'Create a listing'}</h2><p>Share the details so another student can find it.</p></div></div><form className="panel listing-form" onSubmit={createListing}>
        <label>Item title<input required maxLength="150" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Engineering Mathematics textbook"/></label>
        <label>Description<textarea required rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Condition, edition, pickup details..."/></label>
        <div className="form-row"><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select></label><label>Condition<select value={form.condition} onChange={e=>setForm({...form,condition:e.target.value})}>{conditions.map(c=><option key={c}>{c}</option>)}</select></label><label>Price (₹)<input type="number" min="0" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="0"/></label></div>
        <label>Image URL (optional)<input type="url" value={form.image_url} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://..."/></label>
        <button className="btn btn-primary" disabled={busy}>{busy?'Saving...':editingId?'Save changes':'Publish listing ↗'}</button>
        {editingId && <button type="button" className="btn btn-quiet" onClick={()=>{setEditingId(null);setForm(emptyForm);}}>Cancel editing</button>}
      </form></section>}

      {page === 'my-listings' && <section className="content-wrap"><div className="section-heading"><div><span className="eyebrow">YOUR CONTRIBUTIONS</span><h2>My listings</h2><p>Keep your marketplace posts up to date.</p></div><button className="btn btn-primary" onClick={()=>setPage('sell')}>＋ Add item</button></div>
        {mine.length ? <div className="simple-list">{mine.map(x=><div className="simple-row" key={x.id}><div><b>{x.title}</b><p>{x.category} · {money(x.price)}</p></div><div className="actions"><button className="btn btn-quiet btn-small" onClick={()=>editListing(x)}>Edit</button><button className="btn btn-danger btn-small" onClick={()=>removeListing(x.id)}>Remove</button></div></div>)}</div> : <div className="empty-state"><h3>You haven't listed anything yet</h3><button className="btn btn-primary" onClick={()=>setPage('sell')}>Create your first listing</button></div>}
      </section>}

      {page === 'requests' && <section className="content-wrap"><div className="section-heading"><div><span className="eyebrow">EXCHANGE ACTIVITY</span><h2>Your requests</h2><p>Track the exchanges you started and the ones sent to you.</p></div></div>
        <div className="two-col"><div><h3 className="subhead">Received</h3>{received.length ? received.map(r=><div className="request-card" key={r.id}><b>{r.title}</b><p>From {r.requester_name}</p><p>{r.message}</p><span className={`status ${r.status}`}>{r.status}</span>{r.status==='pending' && <div className="actions"><button className="btn btn-primary btn-small" onClick={()=>respondToRequest(r.id,'accepted')}>Accept</button><button className="btn btn-quiet btn-small" onClick={()=>respondToRequest(r.id,'rejected')}>Decline</button></div>}</div>) : <p className="muted">No incoming requests yet.</p>}</div>
        <div><h3 className="subhead">Sent</h3>{sent.length ? sent.map(r=><div className="request-card" key={r.id}><b>{r.title}</b><p>Owner: {r.owner_name}</p><p>{r.message}</p><span className={`status ${r.status}`}>{r.status}</span></div>) : <p className="muted">You haven't sent any requests.</p>}</div></div>
      </section>}

      {page === 'admin' && user?.role === 'admin' && <section className="content-wrap"><div className="section-heading"><div><span className="eyebrow">PLATFORM CONTROL</span><h2>Admin dashboard</h2><p>Review users and moderate marketplace listings.</p></div></div><h3 className="subhead">Users ({users.length})</h3><div className="simple-list">{users.map(u=><div className="simple-row" key={u.id}><div><b>{u.name}</b><p>{u.email} · {u.role} · {u.is_active?'Active':'Inactive'}</p></div>{u.id!==user.id && <button className="btn btn-quiet btn-small" onClick={()=>toggleUser(u.id,!!u.is_active)}>{u.is_active?'Deactivate':'Activate'}</button>}</div>)}</div><h3 className="subhead gap-top">Listings ({adminListings.length})</h3><div className="simple-list">{adminListings.map(l=><div className="simple-row" key={l.id}><div><b>{l.title}</b><p>{l.owner_name} · {l.status}</p></div>{l.status!=='removed' && <button className="btn btn-danger btn-small" onClick={()=>adminRemove(l.id)}>Remove</button>}</div>)}</div></section>}

    </main>
    <footer><div className="footer-brand">Campus<span>Swap</span></div><p>Better finds. Less waste. Stronger campus connections.</p><small>© {new Date().getFullYear()} CampusSwap · Built for students, by students.</small></footer>
  </div>;
}

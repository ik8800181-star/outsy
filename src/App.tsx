import { useEffect, useMemo, useState } from 'react'
import {
  Activity as ActivityIcon, ArrowRight, CalendarDays, Check, ChevronDown,
  CircleUserRound, Clock3, Compass, Filter, Globe2, MapPin, Menu, Plus,
  Search, ShieldCheck, SlidersHorizontal, Sparkles, Users, X, Zap
} from 'lucide-react'
import type { Activity, Sport } from './types'
import { loadActivities, saveActivities } from './storage'

type Tab = 'Discover' | 'My activities'
const sports: (Sport | 'All sports')[] = ['All sports','Cricket','Football','Basketball','Badminton','Running','Cycling','Tennis','Other']
const sportEmoji: Record<string,string> = { Cricket:'🏏', Football:'⚽', Basketball:'🏀', Badminton:'🏸', Running:'🏃', Cycling:'🚴', Tennis:'🎾', Other:'✨' }
const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric' })

function App() {
  const [activities, setActivities] = useState<Activity[]>(loadActivities)
  const [tab, setTab] = useState<Tab>('Discover')
  const [sport, setSport] = useState('All sports')
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [notice, setNotice] = useState('')
  const [profileOpen, setProfileOpen] = useState(false)
  const [newActivity, setNewActivity] = useState({
    title:'', sport:'Cricket' as Sport, city:'', venue:'', date:'', time:'', skill:'All levels' as Activity['skill'], capacity:'10', description:''
  })

  useEffect(() => { saveActivities(activities) }, [activities])

  const visible = useMemo(() => activities.filter(a => {
    const isMine = tab === 'My activities' ? (a.mine || a.joined) : true
    const matchesSport = sport === 'All sports' || a.sport === sport
    const haystack = `${a.title} ${a.city} ${a.venue} ${a.sport}`.toLowerCase()
    const matchesQuery = haystack.includes(query.toLowerCase())
    const matchesCity = !city || a.city.toLowerCase().includes(city.toLowerCase())
    return isMine && matchesSport && matchesQuery && matchesCity
  }), [activities, tab, sport, query, city])

  const joinedCount = activities.filter(a => a.joined).length
  const myCreatedCount = activities.filter(a => a.mine).length

  function joinActivity(id: string) {
    setActivities(items => items.map(a => a.id === id ? { ...a, joined: !a.joined, spots: a.joined ? a.spots + 1 : Math.max(0, a.spots - 1), status: !a.joined && a.spots <= 1 ? 'Full' : 'Open' } : a))
    setNotice('Your activity list has been updated.')
    window.setTimeout(() => setNotice(''), 2600)
  }

  function createActivity(e: React.FormEvent) {
    e.preventDefault()
    if (!newActivity.title || !newActivity.city || !newActivity.venue || !newActivity.date || !newActivity.time) return
    const capacity = Math.max(2, Number(newActivity.capacity) || 10)
    const item: Activity = {
      ...newActivity, id: `user-${Date.now()}`, spots: capacity - 1, capacity,
      host:'You', hostInitials:'YO', joined:true, mine:true, status:'Open'
    }
    setActivities(items => [item, ...items])
    setShowCreate(false)
    setTab('My activities')
    setSport('All sports'); setQuery(''); setCity('')
    setNewActivity({ title:'', sport:'Cricket', city:'', venue:'', date:'', time:'', skill:'All levels', capacity:'10', description:'' })
    setNotice('Your activity is live in this demo.')
    window.setTimeout(() => setNotice(''), 3000)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#" onClick={() => {setTab('Discover'); setSport('All sports')}}>
            <span className="brand-mark"><Zap size={19} fill="currentColor" /></span>
            <span>dayquest<span className="brand-period">.</span></span>
          </a>
          <nav className="desktop-nav">
            <button className={tab === 'Discover' ? 'nav-link active' : 'nav-link'} onClick={() => setTab('Discover')}><Compass size={16}/> Discover</button>
            <button className={tab === 'My activities' ? 'nav-link active' : 'nav-link'} onClick={() => setTab('My activities')}><CalendarDays size={16}/> My activities</button>
          </nav>
          <div className="top-actions">
            <span className="global-pill"><Globe2 size={14}/> Built for everywhere</span>
            <button className="avatar-button" onClick={() => setProfileOpen(!profileOpen)} aria-label="Open profile"><span>Y</span><ChevronDown size={14}/></button>
            {profileOpen && <div className="profile-menu"><strong>Your demo profile</strong><span>Guest player</span><small>Sign-in will be added with the backend.</small></div>}
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-glow glow-one"/><div className="hero-glow glow-two"/>
          <div className="hero-content">
            <div className="eyebrow"><span className="eyebrow-dot"/> THE WORLD IS YOUR PLAYGROUND</div>
            <h1>Find your people.<br/><em>Play more.</em></h1>
            <p className="hero-copy">Good games happen when the right people show up. Discover local sports, find teammates and make plans that actually happen.</p>
            <div className="hero-buttons">
              <button className="button button-primary" onClick={() => document.getElementById('discover')?.scrollIntoView({behavior:'smooth'})}>Explore activities <ArrowRight size={17}/></button>
              <button className="button button-ghost" onClick={() => setShowCreate(true)}><Plus size={17}/> Create an activity</button>
            </div>
            <div className="hero-proof"><div className="proof-avatars"><span>H</span><span>A</span><span>U</span><span>+</span></div><span>Made for people who would rather be out there.</span></div>
          </div>
          <div className="hero-art" aria-label="Sports activity illustration">
            <div className="orbit orbit-a"/><div className="orbit orbit-b"/>
            <div className="art-ball ball-one">⚽</div><div className="art-ball ball-two">🏀</div><div className="art-ball ball-three">🏏</div>
            <div className="art-card card-top"><span className="live-dot"/> OPEN GAME <b>5 spots left</b></div>
            <div className="art-center"><div className="center-icon">🏃</div><span>GO PLAY</span><small>Make today count</small></div>
            <div className="art-card card-bottom"><Users size={15}/><span>Better together</span><b>↗</b></div>
          </div>
          <div className="hero-bottom"><span>01 / DISCOVER YOUR NEXT GAME</span><span>SCROLL TO EXPLORE ↓</span></div>
        </section>

        <section className="content-section" id="discover">
          <div className="section-heading">
            <div><div className="section-kicker">YOUR NEXT ADVENTURE STARTS HERE</div><h2>{tab === 'Discover' ? 'Find a game.' : 'Your activities.'} <span>{tab === 'Discover' ? 'Meet your crew.' : 'Keep moving.'}</span></h2><p>{tab === 'Discover' ? 'From a quick pickup game to a weekend adventure — there is a place for you.' : 'The games you have created or joined will show up here.'}</p></div>
            <button className="button button-dark" onClick={() => setShowCreate(true)}><Plus size={17}/> Host a game</button>
          </div>

          <div className="stats-row">
            <div className="stat"><span className="stat-icon mint"><ActivityIcon size={17}/></span><div><strong>{activities.length}</strong><small>Activities to explore</small></div></div>
            <div className="stat"><span className="stat-icon peach"><Users size={17}/></span><div><strong>{joinedCount}</strong><small>You've joined</small></div></div>
            <div className="stat"><span className="stat-icon lilac"><CalendarDays size={17}/></span><div><strong>{myCreatedCount}</strong><small>Hosted by you</small></div></div>
            <div className="stat-note"><ShieldCheck size={16}/> Start with public meetups and get to know your crew.</div>
          </div>

          <div className="toolbar">
            <div className="tabs"><button className={tab==='Discover'?'tab active':'tab'} onClick={()=>setTab('Discover')}>Discover</button><button className={tab==='My activities'?'tab active':'tab'} onClick={()=>setTab('My activities')}>My activities <span>{joinedCount + myCreatedCount}</span></button></div>
            <div className="search-tools">
              <label className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search sports, games, places..."/></label>
              <button className={showFilters?'filter-button selected':'filter-button'} onClick={()=>setShowFilters(!showFilters)}><SlidersHorizontal size={16}/> Filters</button>
            </div>
          </div>
          {showFilters && <div className="filter-panel"><label>City or area<input value={city} onChange={e=>setCity(e.target.value)} placeholder="e.g. London, Peshawar"/></label><button className="clear-filters" onClick={()=>{setCity('');setSport('All sports');setQuery('')}}>Clear filters</button></div>}
          <div className="sport-chips">{sports.map(s=><button key={s} onClick={()=>setSport(s)} className={sport===s?'sport-chip selected':'sport-chip'}>{s!=='All sports' && <span>{sportEmoji[s]}</span>}{s}</button>)}</div>

          <div className="results-line"><span><strong>{visible.length}</strong> {visible.length===1?'activity':'activities'} {tab==='Discover'?'to explore':'in your list'}</span><span className="sort-label"><Filter size={14}/> Soonest first</span></div>
          {visible.length ? <div className="activity-grid">{visible.map(a=><ActivityCard key={a.id} activity={a} onJoin={()=>joinActivity(a.id)}/>)}</div> : <div className="empty-state"><div>🧭</div><h3>No activities found</h3><p>Try another sport or clear your search. You could also be the first to host one.</p><button className="button button-primary" onClick={()=>{setSport('All sports');setQuery('');setCity('');setTab('Discover')}}>Clear search</button></div>}
        </section>

        <section className="bottom-cta"><div className="cta-orb">✦</div><div><div className="section-kicker">DON'T JUST SCROLL THROUGH LIFE</div><h2>Your next game is<br/><em>one plan away.</em></h2><p>Bring people together. Make time for play.</p></div><button className="button button-primary" onClick={()=>setShowCreate(true)}>Create your first game <ArrowRight size={17}/></button></section>
      </main>
      <footer><a className="brand footer-brand" href="#"><span className="brand-mark"><Zap size={16} fill="currentColor"/></span><span>dayquest<span className="brand-period">.</span></span></a><span>Find your people. Play more.</span><span>Early product build · 2026</span></footer>

      {notice && <div className="toast"><Check size={17}/>{notice}</div>}
      {showCreate && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowCreate(false)}}><form className="create-modal" onSubmit={createActivity}>
        <div className="modal-head"><div><div className="section-kicker">BRING YOUR PEOPLE TOGETHER</div><h2>Host a game</h2><p>Set the details. We'll help players find you.</p></div><button type="button" className="close-button" onClick={()=>setShowCreate(false)}><X size={20}/></button></div>
        <div className="form-grid">
          <label className="wide">Activity name<input required value={newActivity.title} onChange={e=>setNewActivity({...newActivity,title:e.target.value})} placeholder="e.g. Sunday morning cricket"/></label>
          <label>Sport<select value={newActivity.sport} onChange={e=>setNewActivity({...newActivity,sport:e.target.value as Sport})}>{sports.slice(1).map(s=><option key={s}>{s}</option>)}</select></label>
          <label>Skill level<select value={newActivity.skill} onChange={e=>setNewActivity({...newActivity,skill:e.target.value as Activity['skill']})}>{['All levels','Beginner','Casual','Intermediate','Advanced'].map(s=><option key={s}>{s}</option>)}</select></label>
          <label>City<input required value={newActivity.city} onChange={e=>setNewActivity({...newActivity,city:e.target.value})} placeholder="City"/></label>
          <label>Venue<input required value={newActivity.venue} onChange={e=>setNewActivity({...newActivity,venue:e.target.value})} placeholder="Park, court or sports ground"/></label>
          <label>Date<input required type="date" min={new Date().toISOString().slice(0,10)} value={newActivity.date} onChange={e=>setNewActivity({...newActivity,date:e.target.value})}/></label>
          <label>Start time<input required type="time" value={newActivity.time} onChange={e=>setNewActivity({...newActivity,time:e.target.value})}/></label>
          <label>Player capacity<input required type="number" min="2" max="100" value={newActivity.capacity} onChange={e=>setNewActivity({...newActivity,capacity:e.target.value})}/></label>
          <label className="wide">A few details<textarea value={newActivity.description} onChange={e=>setNewActivity({...newActivity,description:e.target.value})} placeholder="What should players know? Equipment, format, meeting point..." rows={3}/></label>
        </div>
        <div className="modal-foot"><span><ShieldCheck size={15}/> Public meetup safety: choose a public venue.</span><button className="button button-primary" type="submit">Publish activity <ArrowRight size={16}/></button></div>
      </form></div>}
    </div>
  )
}

function ActivityCard({activity:a,onJoin}:{activity:Activity,onJoin:()=>void}) {
  const pct = Math.max(0, Math.min(100, ((a.capacity-a.spots)/a.capacity)*100))
  return <article className="activity-card">
    <div className={`card-visual visual-${a.sport.toLowerCase()}`}><span className="sport-emoji">{sportEmoji[a.sport]}</span><span className="card-tag">{a.sport}</span><span className="spots-tag">{a.spots>0?`${a.spots} spots left`:'Almost full'}</span><div className="visual-lines"/></div>
    <div className="card-body">
      <div className="card-date"><CalendarDays size={14}/>{dateLabel(a.date)} <span>·</span><Clock3 size={14}/>{a.time}</div>
      <h3>{a.title}</h3>
      <div className="card-location"><MapPin size={15}/><span>{a.venue}, {a.city}</span></div>
      <div className="card-meta"><span className="skill-tag">{a.skill}</span><span className="host"><span className="host-avatar">{a.hostInitials}</span>Hosted by {a.host}</span></div>
      <div className="capacity"><div className="capacity-track"><span style={{width:`${pct}%`}}/></div><small>{a.capacity-a.spots} / {a.capacity} players</small></div>
      <button className={a.mine?'join-button own':a.joined?'join-button joined':'join-button'} onClick={onJoin} disabled={a.mine}>{a.mine?'Your activity':a.joined?<><Check size={16}/> Joined · Leave</>:'Request to join'}{!a.mine&&!a.joined&&<ArrowRight size={16}/>}</button>
    </div>
  </article>
}

export default App

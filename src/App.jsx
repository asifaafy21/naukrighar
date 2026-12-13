import React, { useEffect, useMemo, useState } from 'react'
import ResumeBuilder from './ResumeBuilder'
import { LegalPage } from './LegalPages'
import { Search, MapPin, BriefcaseBusiness, Clock3, ArrowUpRight, MoreVertical, X, ShieldCheck, Building2, GraduationCap, HeartPulse, Landmark, Code2, Users, RefreshCw, ChevronDown, Check } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient'

const categories = [
  { name: 'Government', icon: Landmark },
  { name: 'IT & Software', icon: Code2 },
  { name: 'Teaching', icon: GraduationCap },
  { name: 'Medical', icon: HeartPulse },
  { name: 'Banking', icon: Building2 },
  { name: 'Army', icon: ShieldCheck },
  { name: 'Engineering', icon: Code2 },
  { name: 'Finance', icon: Building2 },
  { name: 'Police', icon: ShieldCheck },
  { name: 'Sales', icon: Users },
  { name: 'Sindh', icon: MapPin },
  { name: 'Punjab', icon: MapPin },
  { name: 'KPK', icon: MapPin },
  { name: 'Balochistan', icon: MapPin },
  { name: 'Azad Kashmir', icon: MapPin },
  { name: 'Other', icon: Users },
]
const cities = ['All Pakistan', 'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Peshawar', 'Quetta', 'Multan', 'Faisalabad', 'Gujranwala', 'Hyderabad', 'Sialkot', 'Remote']

const heroSlides = [
  { image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=1600&h=900&q=88', alt: 'Professional woman exploring career opportunities', role: 'Find Your Next Opportunity' },
  { image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1600&h=900&q=88', alt: 'Professional woman ready for her next career step', role: 'Build Your Future With Confidence' },
  { image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1600&h=900&q=88', alt: 'Professional man exploring new career opportunities', role: 'Discover Jobs Across Pakistan' },
]

function safeExternalUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : ''
  } catch { return '' }
}

function safeEmployerApplyUrl(value) {
  const safe = safeExternalUrl(value)
  if (!safe) return ''
  try {
    const parsed = new URL(safe)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    const allowedBopRozee = host === 'rozee.pk' && parsed.pathname.toLowerCase().includes('/the-bank-of-punjab-bop-segment-head-digital-lending')
    const blocked = ['skillzdunya.com', 'facebook.com', 'google.com', 'rozee.pk', 'mustakbil.com', 'paperpk.com', 'jobz.pk', 'ilmkidunya.com']
    return blocked.some(domain => host === domain || host.endsWith('.' + domain)) && !allowedBopRozee ? '' : safe
  } catch { return '' }
}

// Adsterra placements are intentionally disabled across the public website.
function AdsterraBanner() { return null }
function AdsterraNative() { return null }
function prettyDate(value) {
  if (!value) return 'Recently posted'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Recently posted' : date.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}


const ADMIN_EMAIL = 'asifalijamali124365@gmail.com'

function AdminPanel() {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState(ADMIN_EMAIL)
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [authBusy, setAuthBusy] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [accountBusy, setAccountBusy] = useState(false)
  const [jobs, setJobs] = useState([])
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const blankJob = { company_logo_url:'', title: '', company: '', city: '', category: 'Government', job_type: 'full_time', work_mode: 'onsite', experience: '', qualification: '', status: 'pending', description: '', apply_instructions: '', apply_url: '', application_email: '', contact_phone: '', is_verified: false, salary: '', last_date: '' }
  const [form, setForm] = useState(blankJob)
  const [visitorStats, setVisitorStats] = useState({ total: 0, today: 0 })
  const [jobSearch, setJobSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [jobPage, setJobPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [siteSettings, setSiteSettings] = useState({})
  const [publicStats, setPublicStats] = useState({ resumes: 0, visitors: 0 })
  const [siteForm, setSiteForm] = useState({site_name:'NaukriGhar',hero_title:'Pakistan’s next big career move starts here.',hero_subtitle:'Explore government, private and newspaper vacancies from across Pakistan.',top_line:'Pakistan’s opportunities, all in one place',footer_text:'Job opportunities across Pakistan, all in one place.',footer_cta:'Ready for a better opportunity?',logo_url:'',banner_url:'',favicon_url:''})
  const [settingsBusy, setSettingsBusy] = useState(false)
  const [uploadingAsset, setUploadingAsset] = useState('')
  const [settingsTab, setSettingsTab] = useState('jobs')
  const pageSize = 10
  const filteredJobs = jobs.filter(job => (statusFilter === 'all' || job.status === statusFilter) && `${job.title || ''} ${job.company || ''} ${job.city || ''}`.toLowerCase().includes(jobSearch.trim().toLowerCase()))
  const pageCount = Math.max(1, Math.ceil(filteredJobs.length / pageSize))
  const visibleJobs = filteredJobs.slice((jobPage - 1) * pageSize, jobPage * pageSize)

  useEffect(() => {
    if (!isSupabaseConfigured) { setChecking(false); setMessage('Database connection is not configured.'); return }
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null))
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setAuthMode('reset')
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let active = true
    async function verifyAdmin() {
      setChecking(true)
      setIsAdmin(false)
      if (!session?.user) { setChecking(false); return }
      const { data, error } = await supabase.from('admin_users').select('user_id,role').eq('user_id', session.user.id).maybeSingle()
      if (!active) return
      if (error) setMessage('Admin permission could not be checked. Please try again.')
      else if (data) { setIsAdmin(true); setMessage('') }
      else setMessage('Email verified. Admin activation is the remaining step; your account has not been given admin access yet.')
      setChecking(false)
    }
    verifyAdmin()
    return () => { active = false }
  }, [session])

  async function handleAuth(event) {
    event.preventDefault()
    setMessage('')
    setAuthBusy(true)
    const cleanEmail = email.trim().toLowerCase()
    let error = null
    if (authMode === 'signup') {
      if (cleanEmail !== ADMIN_EMAIL) {
        setMessage('Use the approved owner email address to create the first administrator account.')
        setAuthBusy(false)
        return
      }
      const result = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { emailRedirectTo: window.location.origin + '/admin' }
      })
      error = result.error
      if (!error) setMessage('Account request created. Open the verification email in your inbox to confirm your account, then sign in.')
    } else if (authMode === 'forgot') {
      const result = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin + '/admin'
      })
      error = result.error
      if (!error) setMessage('A password reset link has been sent to your email. Open the link on this website to continue.')
    } else if (authMode === 'reset') {
      const result = await supabase.auth.updateUser({ password })
      error = result.error
      if (!error) {
        setPassword('')
        setAuthMode('login')
        setMessage('Your password has been updated. Sign in with your new password.')
        await supabase.auth.signOut()
      }
    } else {
      const result = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      error = result.error
      if (!error) setMessage('')
    }
    if (error) setMessage(error.message)
    setAuthBusy(false)
  }

  async function changeAccountEmail(event) {
    event.preventDefault()
    setAccountBusy(true)
    setMessage('')
    const { error } = await supabase.auth.updateUser({ email: newEmail.trim().toLowerCase() })
    setMessage(error ? error.message : 'Your email change request has been sent. Complete the confirmation using the link sent to your new email address.')
    setAccountBusy(false)
  }

  async function loadAdminJobs() {
    setRefreshing(true)
    const { data, error } = await supabase.from('jobs').select('*').order('created_at', { ascending: false }).limit(500)
    if (error) setMessage('Could not refresh jobs: ' + error.message)
    else { setJobs(data || []); setJobPage(1); setMessage('The job list has been refreshed.') }
    setRefreshing(false)
  }
  async function loadSiteSettings() {
    const {data,error}=await supabase.from('site_settings').select('settings').eq('id',1).maybeSingle()
    if(error){setMessage('Could not load website settings: '+error.message);return}
    if(data?.settings){setSiteSettings(data.settings);setSiteForm(v=>({...v,...data.settings}))}
  }
  async function uploadAsset(event,key) {
    const file=event.target.files?.[0]; if(!file)return
    if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)||file.size>5*1024*1024){setMessage('Upload a PNG, JPG, WEBP, or SVG image (maximum 5 MB).');event.target.value='';return}
    setUploadingAsset(key); const path=key+'/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'')
    const {error}=await supabase.storage.from('site-assets').upload(path,file,{upsert:false,contentType:file.type})
    if(error)setMessage('Image upload fail: '+error.message)
    else {const {data}=supabase.storage.from('site-assets').getPublicUrl(path);setSiteForm(v=>({...v,[key]:data.publicUrl}));setMessage('Image uploaded. Select Save website changes to apply it.')}
    setUploadingAsset('');event.target.value=''
  }
  async function saveSiteSettings(event){event.preventDefault();setSettingsBusy(true);setMessage('');const {error}=await supabase.from('site_settings').upsert({id:1,settings:siteForm,updated_at:new Date().toISOString()});if(error)setMessage('Could not save settings: '+error.message);else{setSiteSettings(siteForm);setMessage('Website settings have been saved.')};setSettingsBusy(false)
  }

  useEffect(() => { if (isAdmin) { loadAdminJobs(); loadVisitorStats(); loadSiteSettings() } }, [isAdmin])

  async function loadVisitorStats() {
    const [{ count, error }, { data, error: todayError }] = await Promise.all([
      supabase.from('page_visits').select('*', { count: 'exact', head: true }),
      supabase.from('page_visits').select('session_id').eq('visited_on', new Date().toISOString().slice(0, 10))
    ])
    if (!error && !todayError) setVisitorStats({ total: count || 0, today: new Set((data || []).map(row => row.session_id)).size })
  }

  function startEdit(job) {
    setEditing(job.id)
    setForm({ title: job.title || '', company: job.company || '', city: job.city || '', category: job.category || 'Other', job_type: job.job_type || 'full_time', work_mode: job.work_mode || 'onsite', experience: job.experience || '', qualification: job.qualification || '', status: job.status || 'pending', description: job.description || '', apply_instructions: job.apply_instructions || '', company_logo_url: job.company_logo_url || '', apply_url: job.apply_url || '', application_email: job.application_email || '', contact_phone: job.contact_phone || '', is_verified: !!job.is_verified, salary: job.salary || '', last_date: job.last_date || '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function saveJob(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    const safeApplyUrl = safeEmployerApplyUrl(form.apply_url)
    const hasApplicationChannel = Boolean(safeApplyUrl || form.application_email.trim() || form.contact_phone.trim())
    const dateHasPassed = Boolean(form.last_date && new Date(form.last_date + 'T23:59:59') < new Date())
    if (form.status === 'published' && dateHasPassed) {
      setMessage('The application deadline has passed. This job will appear in All Jobs with an Expired label.')
      setSaving(false)
      return
    }
    if (form.status === 'published' && !hasApplicationChannel) {
      setMessage('To publish this job, add an application link, email address, or contact phone number to the listing.')
      setSaving(false)
      return
    }
    const payload = { ...form, status: dateHasPassed && form.status !== 'hidden' ? 'expired' : form.status, is_verified: hasApplicationChannel, apply_url: safeApplyUrl || null, last_date: form.last_date || null, updated_at: new Date().toISOString() }
    const result = editing
      ? await supabase.from('jobs').update(payload).eq('id', editing)
      : await supabase.from('jobs').insert(payload)
    if (result.error) setMessage('Save failed: ' + result.error.message)
    else {
      setMessage(editing ? 'Job updated.' : 'Job added.')
      setForm(blankJob); setEditing(null); await loadAdminJobs()
    }
    setSaving(false)
  }

  async function changeStatus(job, status) {
    if (status === 'published' && job.last_date && new Date(job.last_date + 'T23:59:59') < new Date()) {
      setMessage('The application deadline for this job has passed. It will remain in the expired archive.')
      return
    }
    const hasApplicationChannel = Boolean(safeEmployerApplyUrl(job.apply_url) || job.application_email || job.contact_phone)
    if (status === 'published' && !hasApplicationChannel) {
      setMessage('To publish this job, add an application link, email address, or contact phone number to the listing.')
      return
    }
    const { data, error } = await supabase.from('jobs').update({ status, is_verified: status === 'published' ? hasApplicationChannel : job.is_verified, updated_at: new Date().toISOString() }).eq('id', job.id).select('id,status').maybeSingle()
    if (error) setMessage('Publish/status update fail: ' + error.message)
    else if (!data) setMessage('The database did not update the job. Check administrator permissions or the row-level security (RLS) policy.')
    else { setMessage(status === 'published' ? 'Job has been published successfully.' : 'Job status has been updated.'); await loadAdminJobs() }
  }

  async function deleteJob(job) {
    if (!window.confirm('Delete this job permanently?')) return
    const { error } = await supabase.from('jobs').delete().eq('id', job.id)
    setMessage(error ? 'Could not delete this job.' : 'Job deleted.')
    if (!error) loadAdminJobs()
  }

  async function signOut() { await supabase.auth.signOut(); setSession(null); setIsAdmin(false) }

  return (
    <div className="admin-shell">
      <header className="admin-top"><a className="brand" href="/"><span className="brand-mark">N</span><span>Naukri<span>Ghar</span><small>ADMIN CONSOLE</small></span></a><a className="admin-back" href="/">← View website</a></header>
      <main className="admin-container">
        <div className="admin-heading"><div><span className="admin-kicker">NAUKRIGHAR CONTROL ROOM</span><h1>Admin dashboard</h1><p>Manage job listings and publication status.</p></div>{isAdmin && <button className="admin-secondary" onClick={signOut}>Sign out</button>}</div>
        {message && <div className="admin-message">{message}</div>}
        {checking ? <div className="admin-panel">Checking secure admin access…</div> : (!session || authMode === 'reset') ? (
          <section className="admin-login admin-panel">
            <div className="admin-lock"><ShieldCheck size={27}/></div>
            <span className="admin-kicker">NAUKRIGHAR OWNER ACCESS</span>
            <h2>{authMode === 'signup' ? 'Create admin account' : authMode === 'forgot' ? 'Forgot password?' : authMode === 'reset' ? 'Set a new password' : 'Welcome back'}</h2>
            <p>{authMode === 'signup' ? 'Use the approved email address and a strong password to create the owner account.' : authMode === 'forgot' ? 'Enter your account email address. A password reset link will be sent to your inbox.' : authMode === 'reset' ? 'Set a new, strong password for your administrator account.' : 'Sign in securely using your administrator email and password.'}</p>
            <form onSubmit={handleAuth}>
              {authMode !== 'reset' && <><label>Email address</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></>}
              {(authMode === 'login' || authMode === 'signup' || authMode === 'reset') && <><label>Password {authMode !== 'login' && <span>(minimum 8 characters)</span>}</label><input type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}/></>}
              <button className="admin-primary" type="submit" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'signup' ? 'Create account' : authMode === 'forgot' ? 'Send reset link' : authMode === 'reset' ? 'Update password' : 'Login to dashboard'} <ArrowUpRight size={16}/></button>
            </form>
            <div className="admin-auth-links">
              {authMode === 'login' && <><button type="button" onClick={()=>setAuthMode('signup')}>Create account</button><button type="button" onClick={()=>setAuthMode('forgot')}>Forgot password?</button></>}
              {authMode !== 'login' && <button type="button" onClick={()=>{setAuthMode('login');setPassword('')}}>Back to login</button>}
            </div>
            <small>Administrator access is available only to accounts approved in the database. Email verification is enabled for security.</small>
          </section>
        ) : !isAdmin ? (
          <section className="admin-panel admin-pending"><ShieldCheck size={30}/><h2>Admin activation pending</h2><p>Your email session is verified, but this account is not yet listed as an administrator. No admin permissions have been granted.</p><button className="admin-secondary" onClick={signOut}>Sign out</button></section>
        ) : (
          <>
            <div className="admin-stats"><div><span>Total jobs</span><b>{jobs.length}</b></div><div><span>Published</span><b>{jobs.filter(j=>j.status==='published').length}</b></div><div><span>Pending review</span><b>{jobs.filter(j=>j.status==='pending').length}</b></div><div><span>Hidden</span><b>{jobs.filter(j=>j.status==='hidden').length}</b></div><div><span>Expired</span><b>{jobs.filter(j=>j.status==='expired').length}</b></div></div>
            <div className="admin-stats visitor-stats"><div><span>Total tracked visits</span><b>{visitorStats.total}</b></div><div><span>Today's visitors</span><b>{visitorStats.today}</b></div></div>
            <section className="admin-welcome-card">
              <div><span className="admin-kicker">YOUR WORKSPACE</span><h2>Welcome to your control room</h2><p>Manage jobs, visitors, and website settings—all in one place.</p></div>
              <div className="admin-quick-actions">
                <button type="button" onClick={()=>{setSettingsTab('jobs');setShowForm(true);setEditing(null);setForm(blankJob)}}>＋ Add new job</button>
                <button type="button" onClick={()=>{setSettingsTab('jobs');setShowForm(false);setStatusFilter('pending');setJobPage(1)}}>Review pending</button>
                <button type="button" onClick={()=>setSettingsTab('website')}>Edit website</button>
              </div>
            </section>
            <section className="admin-overview-grid">
              <div className="admin-overview-panel"><div className="admin-overview-title"><div><span className="admin-kicker">PUBLICATION HEALTH</span><h3>Job status overview</h3></div><span className="admin-overview-total">{jobs.length} total</span></div>
                {['published','pending','hidden','expired'].map((status)=>{const count=jobs.filter(j=>j.status===status).length;const pct=jobs.length?Math.round(count/jobs.length*100):0;return <div className="admin-progress-row" key={status}><div><span>{status==='published'?'Published jobs':status==='pending'?'Awaiting review':status==='hidden'?'Hidden jobs':'Expired archive'}</span><b>{count}</b></div><div className="admin-progress-track"><i style={{width:pct+'%'}}/></div></div>})}
              </div>
              <div className="admin-overview-panel"><div className="admin-overview-title"><div><span className="admin-kicker">LATEST UPDATES</span><h3>Recently added jobs</h3></div></div>
                {jobs.slice(0,4).length?jobs.slice(0,4).map(job=><div className="admin-recent-row" key={job.id}><span className="admin-recent-dot"/><div><b>{job.title||'Untitled job'}</b><small>{job.company||'Company not specified'} · {job.city||'Pakistan'}</small></div><em className={'status-'+job.status}>{job.status}</em></div>):<p className="admin-empty">No jobs have been added yet.</p>}
              </div>
            </section>
            <section className="admin-panel admin-account-panel">
              <div className="admin-section-title"><div><span className="admin-kicker">ACCOUNT SETTINGS</span><h2>Admin account</h2></div></div>
              <p className="admin-current-email">Current email: <b>{session?.user?.email}</b></p>
              <form className="admin-email-form" onSubmit={changeAccountEmail}>
                <label>Change email address<input type="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)} placeholder="Enter your new email" required/></label>
                <button className="admin-secondary" type="submit" disabled={accountBusy}>{accountBusy ? 'Sending…' : 'Request email change'}</button>
              </form>
              <p className="admin-help-text">To change your email address, complete the confirmation using the link sent to your new inbox.</p>
            </section>

            <section className="admin-panel admin-list-panel">
              <div className="admin-section-title admin-manage-heading">
                <div><span className="admin-kicker">ALL LISTINGS</span><h2>Manage jobs <small>({filteredJobs.length})</small></h2></div>
                <button className="admin-primary" type="button" onClick={()=>{setEditing(null);setForm(blankJob);setShowForm(v=>!v)}}>{showForm ? 'Close form' : '+ Add job'}</button>
              </div>
              <div className="admin-dashboard-tabs"><button type="button" className={settingsTab==='jobs'?'active':''} onClick={()=>setSettingsTab('jobs')}>Jobs manager</button><button type="button" className={settingsTab==='website'?'active':''} onClick={()=>setSettingsTab('website')}>Website editor</button></div>
              {settingsTab==='jobs' && <div className="admin-job-tools">
                <input aria-label="Search jobs" value={jobSearch} onChange={e=>{setJobSearch(e.target.value);setJobPage(1)}} placeholder="Search job title, company or city…"/>
                <div className="admin-status-tabs">
                  {['all','pending','published','hidden','expired'].map(status=><button type="button" key={status} className={statusFilter===status?'active':''} onClick={()=>{setStatusFilter(status);setJobPage(1)}}>{status==='all'?'All':status==='pending'?'Pending':status==='published'?'Published':status==='hidden'?'Hidden':'Expired'} <span>{status==='all'?jobs.length:jobs.filter(j=>j.status===status).length}</span></button>)}
                </div>
                <button className="admin-secondary" type="button" onClick={loadAdminJobs} disabled={refreshing}><RefreshCw size={13}/>{refreshing?'Refreshing…':' Refresh'}</button>
              </div>}
              {settingsTab==='jobs' && <>{visibleJobs.length ? <div className="admin-job-list">{visibleJobs.map(job=><article className="admin-job-row" key={job.id}>
                <div className="admin-job-info"><b>{job.title}</b><span>{job.company} · {job.city}</span><small className={'status-'+job.status}>{job.status} · {job.category || 'Other'}{(!job.is_verified || !(safeEmployerApplyUrl(job.apply_url)||job.application_email||job.contact_phone)) && job.status!=='published' ? ' · verification needed' : ''}</small></div>
                <div className="admin-job-actions"><button type="button" onClick={()=>{startEdit(job);setShowForm(true);window.scrollTo({top:0,behavior:'smooth'})}}>Edit</button>{job.status!=='published' && <button type="button" className="publish-action" onClick={()=>changeStatus(job,'published')}>Publish</button>}{job.status!=='pending' && <button type="button" onClick={()=>changeStatus(job,'pending')}>Pending</button>}{job.status!=='hidden' && <button type="button" onClick={()=>changeStatus(job,'hidden')}>Hide</button>}<button type="button" className="danger" onClick={()=>deleteJob(job)}>Delete</button></div>
              </article>)}</div> : <p className="admin-empty">No jobs match this filter.</p>}
              <div className="admin-pagination"><span>Page {jobPage} of {pageCount}</span><div><button type="button" disabled={jobPage<=1} onClick={()=>setJobPage(p=>Math.max(1,p-1))}>← Previous</button><button type="button" disabled={jobPage>=pageCount} onClick={()=>setJobPage(p=>Math.min(pageCount,p+1))}>Next →</button></div></div></>}
            </section>
            {settingsTab==='website' && <section className="admin-panel admin-site-editor"><div className="admin-section-title"><div><span className="admin-kicker">LIVE WEBSITE CONTROLS</span><h2>Website editor</h2></div></div><form className="admin-job-form" onSubmit={saveSiteSettings}>
              <label>Website name<input value={siteForm.site_name||''} onChange={e=>setSiteForm({...siteForm,site_name:e.target.value})}/></label>
              <label>Top announcement line<input value={siteForm.top_line||''} onChange={e=>setSiteForm({...siteForm,top_line:e.target.value})}/></label>
              <label className="admin-wide">Homepage heading<input value={siteForm.hero_title||''} onChange={e=>setSiteForm({...siteForm,hero_title:e.target.value})}/></label>
              <label className="admin-wide">Homepage description<textarea rows="3" value={siteForm.hero_subtitle||''} onChange={e=>setSiteForm({...siteForm,hero_subtitle:e.target.value})}/></label>
              <label className="admin-wide">Footer description<textarea rows="3" value={siteForm.footer_text||''} onChange={e=>setSiteForm({...siteForm,footer_text:e.target.value})}/></label>
              <label className="admin-wide">Footer CTA heading<input value={siteForm.footer_cta||''} onChange={e=>setSiteForm({...siteForm,footer_cta:e.target.value})}/></label>
              {['logo_url','banner_url','favicon_url'].map((key)=><label key={key}>{key==='logo_url'?'Logo image':key==='banner_url'?'Homepage banner':'Browser tab icon'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={e=>uploadAsset(e,key)}/>{uploadingAsset===key?'Uploading…':siteForm[key]&&<img className="admin-asset-preview" src={siteForm[key]} alt="Preview"/>}</label>)}
              <div className="admin-wide admin-form-actions"><button className="admin-primary" disabled={settingsBusy}>{settingsBusy?'Saving…':'Save website changes'}</button></div></form><p className="admin-help-text">Images must be 5 MB or smaller. After uploading, select Save website changes.</p></section>}
            {showForm && <section className="admin-panel admin-editor-panel">
              <div className="admin-section-title"><div><span className="admin-kicker">{editing ? 'EDIT LISTING' : 'CREATE LISTING'}</span><h2>{editing ? 'Update job' : 'Add a new job'}</h2></div>{editing && <button type="button" className="admin-secondary" onClick={()=>{setEditing(null);setForm(blankJob);setShowForm(false)}}>Cancel edit</button>}</div>
              <form className="admin-job-form" onSubmit={saveJob}>
                <label>Job title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
                <label>Company<input required value={form.company} onChange={e=>setForm({...form,company:e.target.value})}/></label>
                <label>City<input required value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label>
                <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['Government','IT & Software','IT','Teaching','Medical','Banking','Army','Engineering','Finance','Police','Sales','Sindh','Punjab','KPK','Balochistan','Azad Kashmir','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
                <label>Job type<select value={form.job_type} onChange={e=>setForm({...form,job_type:e.target.value})}>{[['full_time','Full time'],['part_time','Part time'],['contract','Contract'],['internship','Internship'],['temporary','Temporary'],['freelance','Freelance']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                <label>Work mode<select value={form.work_mode} onChange={e=>setForm({...form,work_mode:e.target.value})}>{[['onsite','On-site'],['remote','Remote'],['hybrid','Hybrid']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                <label>Experience<input value={form.experience} onChange={e=>setForm({...form,experience:e.target.value})} placeholder="e.g. 2 years"/></label>
                <label>Qualification<input value={form.qualification} onChange={e=>setForm({...form,qualification:e.target.value})} placeholder="e.g. Bachelor's degree"/></label>
                <label>Publication status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="pending">Pending review</option><option value="published">Publish now</option><option value="hidden">Hidden</option><option value="expired">Expired archive</option></select></label>
                <label>Salary<input value={form.salary} onChange={e=>setForm({...form,salary:e.target.value})} placeholder="e.g. Rs. 50,000 - 70,000"/></label>
                <label>Last date<input type="date" value={form.last_date} onChange={e=>setForm({...form,last_date:e.target.value})}/></label>
                <label>Company logo image<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>5*1024*1024){setMessage('The image must be 5 MB or smaller.');return}setUploadingAsset('job-logo');const path='job-logos/'+Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'');const {error}=await supabase.storage.from('site-assets').upload(path,file,{upsert:false,contentType:file.type});if(error)setMessage('Logo upload fail: '+error.message);else setForm(v=>({...v,company_logo_url:supabase.storage.from('site-assets').getPublicUrl(path).data.publicUrl}));setUploadingAsset('');e.target.value=''}}/>{uploadingAsset==='job-logo'?'Uploading…':form.company_logo_url&&<img className="admin-asset-preview icon-preview" src={form.company_logo_url} alt="Company logo preview"/>}</label>
                <label className="admin-wide">Employer’s official application link<input type="url" value={form.apply_url} onChange={e=>setForm({...form,apply_url:e.target.value})} placeholder="Link to the employer’s official website"/></label>
                <label>Official application email<input type="email" value={form.application_email} onChange={e=>setForm({...form,application_email:e.target.value})} placeholder="careers@company.com"/></label>
                <label>Official contact phone<input type="tel" value={form.contact_phone} onChange={e=>setForm({...form,contact_phone:e.target.value})} placeholder="+92..."/></label>
                <label className="admin-wide"><span><input type="checkbox" checked={form.is_verified} onChange={e=>setForm({...form,is_verified:e.target.checked})}/> I checked this contact on the employer’s official website or advertisement.</span></label>
                <label className="admin-wide">Job description<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
                <label className="admin-wide">How to apply<textarea rows="3" value={form.apply_instructions} onChange={e=>setForm({...form,apply_instructions:e.target.value})} placeholder="Explain the application steps"/></label>
                <div className="admin-wide admin-form-actions"><button className="admin-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add job'}</button><button type="button" className="admin-secondary" onClick={()=>{setShowForm(false);setEditing(null);setForm(blankJob)}}>Cancel</button></div>
              </form>
            </section>}
          </>
        )}
      </main>
    </div>
  )
}

function NewspaperCutting({ job, side, fallbackTitle, onOpen }) {
  return (
    <aside className="newspaper-cutting" aria-label={side + ' job notice summary'}>
      <div className="cutting-paper">
        <div className="cutting-masthead">NAUKRIGHAR <span>JOB DESK</span></div>
        <div className="cutting-edition">{job?.source_name || 'TODAY’S OPPORTUNITIES'} <span>• JOB NOTICE</span></div>
        <div className="cutting-rule" />
        <span className="cutting-kicker">{side} OPENING</span>
        <h3>{job?.title || fallbackTitle}</h3>
        <p className="cutting-employer">{job?.company || 'Explore verified opportunities'}</p>
        <div className="cutting-copy">{job ? (job.description || job.apply_instructions || 'Open the listing to review eligibility and application details.') : 'Fresh vacancies from government and private employers across Pakistan.'}</div>
        <div className="cutting-bottom">
          <span>{job?.city || 'PAKISTAN'}</span>
          <span>{job?.last_date ? 'LAST DATE ' + prettyDate(job.last_date) : 'LATEST LISTINGS'}</span>
        </div>
        <div className="cutting-disclaimer">NAUKRIGHAR JOB SUMMARY · CHECK ORIGINAL NOTICE BEFORE APPLYING</div>
        {job && <button type="button" className="cutting-open" onClick={() => onOpen(job)}>READ JOB DETAILS <ArrowUpRight size={13}/></button>}
      </div>
    </aside>
  )
}

export default function App() {
  const currentPath = window.location.pathname.replace(/\/$/, '')
  if (currentPath === '/admin') return <AdminPanel />
  if (currentPath === '/resume-builder') return <ResumeBuilder />
  if (currentPath === '/terms') return <LegalPage type="terms" />
  if (currentPath === '/privacy-policy') return <LegalPage type="privacy" />
  if (currentPath === '/disclaimer') return <LegalPage type="disclaimer" />
  const expiredArchive = false
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('All Pakistan')
  const [category, setCategory] = useState('All')
  const [jobType, setJobType] = useState('All types')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [openMenuSection, setOpenMenuSection] = useState('')
  const [heroSlide, setHeroSlide] = useState(0)
  const [activeHowStep, setActiveHowStep] = useState(0)
  const [showCareerGuide, setShowCareerGuide] = useState(false)
  const [notice, setNotice] = useState('')
  const [legalType, setLegalType] = useState('')
  const [selectedJob, setSelectedJob] = useState(null)
  const [shareNotice, setShareNotice] = useState('')
  const [showAllJobs, setShowAllJobs] = useState(false)
  const [visibleCount, setVisibleCount] = useState(20)
  const [siteSettings, setSiteSettings] = useState({})
  const [publicStats, setPublicStats] = useState({ resumes: 0, visitors: 0 })
  const [refreshingJobs, setRefreshingJobs] = useState(false)
  const [publicPage, setPublicPage] = useState(1)
  const publicPageSize = 20

  function openJob(job) {
    setSelectedJob(job)
    setShareNotice('')
    const url = new URL(window.location.href)
    url.searchParams.set('job', job.id)
    window.history.pushState({ jobId: job.id }, '', url)
  }

  function closeJob() {
    setSelectedJob(null)
    setShareNotice('')
    const url = new URL(window.location.href)
    url.searchParams.delete('job')
    window.history.pushState({}, '', url)
  }

  function getJobShareUrl(job) {
    const url = new URL(window.location.href)
    url.searchParams.set('job', job.id)
    return url.toString()
  }

  function getJobShareText(job) {
    return `${job.title} at ${job.company || 'Employer'} — view job details on NaukriGhar`
  }

  async function shareJob(job) {
    const shareUrl = getJobShareUrl(job)
    const shareData = { title: `${job.title} | NaukriGhar`, text: getJobShareText(job), url: shareUrl }
    try {
      if (navigator.share) {
        await navigator.share(shareData)
        setShareNotice('')
      } else {
        await navigator.clipboard.writeText(shareUrl)
        setShareNotice('Job link copied. You can now share it on WhatsApp.')
      }
    } catch (error) {
      if (error?.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(shareUrl)
        setShareNotice('Job link copied. You can now share it on WhatsApp.')
      } catch {
        setShareNotice('Job link: ' + shareUrl)
      }
    }
  }

  async function loadJobs() {
    setLoading(true)
    setRefreshingJobs(true)
    setNotice('')
    if (!isSupabaseConfigured) {
      setJobs([])
      setNotice('Website design is ready. Database connection will be enabled during deployment setup.')
      setLoading(false); setRefreshingJobs(false)
      return
    }
    const { data, error } = await supabase.from('jobs')
      .select('id,title,company,city,category,tags,job_type,work_mode,description,last_date,expires_at,posted_at,is_verified,apply_url,application_email,contact_phone,source_name,source_url,department,salary,experience,qualification,apply_instructions,company_logo_url,status')
      .in('status', ['published', 'expired'])
      .order('posted_at', { ascending: false })
      .limit(300)
    if (error) {
      setNotice('Jobs could not be loaded right now. Please try again shortly.')
      setJobs([])
    } else {
      setJobs(data || [])
    }
    setLoading(false)
    setRefreshingJobs(false)
  }

  useEffect(() => { loadJobs() }, [])
  useEffect(() => { const timer = window.setInterval(() => setHeroSlide(index => (index + 1) % heroSlides.length), 3000); return () => window.clearInterval(timer) }, [])
  useEffect(() => { if(!isSupabaseConfigured)return; supabase.rpc('get_public_site_stats').then(({data,error})=>{if(!error&&data?.[0])setPublicStats({resumes:Number(data[0].resumes_built)||0,visitors:Number(data[0].total_visitors)||0})}) }, [])
  useEffect(() => { if(!isSupabaseConfigured)return; supabase.from('site_settings').select('settings').eq('id',1).maybeSingle().then(({data})=>{if(data?.settings)setSiteSettings(data.settings)}) }, [])
  useEffect(() => { if(siteSettings.favicon_url){let link=document.querySelector("link[rel~='icon']");if(!link){link=document.createElement('link');link.rel='icon';document.head.appendChild(link)}link.href=siteSettings.favicon_url} }, [siteSettings.favicon_url])

  useEffect(() => {
    if (!jobs.length) return
    const jobId = new URLSearchParams(window.location.search).get('job')
    if (jobId) setSelectedJob(jobs.find(job => String(job.id) === jobId) || null)
  }, [jobs])

  useEffect(() => {
    function syncJobFromUrl() {
      const jobId = new URLSearchParams(window.location.search).get('job')
      setSelectedJob(jobId ? jobs.find(job => String(job.id) === jobId) || null : null)
    }
    window.addEventListener('popstate', syncJobFromUrl)
    return () => window.removeEventListener('popstate', syncJobFromUrl)
  }, [jobs])

  useEffect(() => {
    if (!selectedJob) return
    function closeOnEscape(event) { if (event.key === 'Escape') closeJob() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selectedJob])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    try {
      let sessionId = window.localStorage.getItem('naukrighar_visitor_id')
      if (!sessionId) {
        sessionId = window.crypto?.randomUUID?.()
        if (!sessionId) return
        window.localStorage.setItem('naukrighar_visitor_id', sessionId)
      }
      supabase.from('page_visits')
        .insert({ session_id: sessionId, page_path: window.location.pathname || '/' })
        .then(({ error }) => { if (error && error.code !== '23505') console.warn('Visitor tracking unavailable:', error.message); else supabase.rpc('get_public_site_stats').then(({data,statsError})=>{if(!statsError&&data?.[0])setPublicStats({resumes:Number(data[0].resumes_built)||0,visitors:Number(data[0].total_visitors)||0})}) })
    } catch (error) { console.warn('Visitor tracking unavailable:', error) }
  }, [])

  const filteredJobs = useMemo(() => jobs.filter(job => {
    const now = new Date()
    const haystack = [job.title, job.company, job.city, job.category, job.description].filter(Boolean).join(' ').toLowerCase()
    const matchesSearch = !search || haystack.includes(search.toLowerCase())
    const matchesCity = city === 'All Pakistan' || (job.city || '').toLowerCase().split(',').map(x => x.trim()).includes(city.toLowerCase()) || (job.city || '').toLowerCase().includes(city.toLowerCase())
    const jobCategory = (job.category || '').toLowerCase().trim()
    const matchesCategory = category === 'All' || (category === 'IT & Software'
      ? ['it & software', 'it', 'software'].some(term => jobCategory.includes(term))
      : ['sindh','punjab','kpk','balochistan','azad kashmir'].includes(category.toLowerCase())
        ? (job.tags || []).some(tag => String(tag).toLowerCase() === category.toLowerCase())
        : jobCategory === category.toLowerCase() || jobCategory.includes(category.toLowerCase()))
    const matchesType = jobType === 'All types' || (job.job_type || '').toLowerCase().replace('_', ' ') === jobType.toLowerCase()
    return matchesSearch && matchesCity && matchesCategory && matchesType
  }), [jobs, search, city, category, jobType, expiredArchive])

  const availableCities = useMemo(() => [...new Set(jobs.flatMap(job => (job.city || '').split(',').map(value => value.trim()).filter(Boolean)))].filter(value => value && value.toLowerCase() !== 'pakistan').sort((a,b) => a.localeCompare(b)), [jobs])
  const locationOptions = useMemo(() => [...new Set([...cities.slice(1), ...availableCities])].sort((a,b) => a.localeCompare(b)), [availableCities])
  const categoryCount = name => jobs.filter(job => { const value=(job.category||'').toLowerCase(); return name==='All' || (name==='IT & Software' ? ['it','it & software','software'].some(x=>value.includes(x)) : value===name.toLowerCase() || value.includes(name.toLowerCase())) }).length
  const publicPageCount = Math.max(1, Math.ceil(filteredJobs.length / publicPageSize))
  const shownJobs = showAllJobs ? filteredJobs.slice((publicPage-1)*publicPageSize, publicPage*publicPageSize) : filteredJobs.slice(0, 4)

  return (
    <div className="site-shell">
      {siteSettings.banner_url && <div className="brand-cover"><img src={siteSettings.banner_url} alt={(siteSettings.site_name||'NaukriGhar')+' banner'} /></div>}
      <div className="topline"><div className="container topline-inner"><span>{siteSettings.top_line || 'Pakistan’s opportunities, all in one place'}</span><span className="topline-right">Government <i /> Private <i /> Newspaper jobs</span></div></div>
      <header className="header">
        <div className="container nav">
          <a className="brand" href="#"><span className="brand-mark">N</span><span>NaukriGhar<small>FIND · APPLY · GROW</small></span></a>
          <button className={mobileMenu ? 'menu-btn menu-btn-open' : 'menu-btn'} aria-label="Open full menu" aria-expanded={mobileMenu} onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={23}/> : <MoreVertical size={25}/>}</button>
          <nav className={mobileMenu ? 'nav-links open' : 'nav-links'} aria-hidden={!mobileMenu}>
            <a className="active" href="#jobs" onClick={() => setMobileMenu(false)}>Find Jobs</a>
            <div className="menu-filter-group">
              <button type="button" className="menu-filter-toggle" aria-expanded={openMenuSection === 'categories'} onClick={() => setOpenMenuSection(openMenuSection === 'categories' ? '' : 'categories')}><BriefcaseBusiness size={16}/> Categories <ChevronDown size={15}/></button>
              {openMenuSection === 'categories' && <div className="menu-filter-options"><button type="button" className={category === 'All' ? 'menu-filter-option selected' : 'menu-filter-option'} onClick={() => {setCategory('All');setShowAllJobs(true);setPublicPage(1);setMobileMenu(false);setOpenMenuSection('')}}><span>All categories</span>{category === 'All' && <Check size={15}/>}</button>{categories.map(({name,icon:Icon}) => <button type="button" key={name} className={category === name ? 'menu-filter-option selected' : 'menu-filter-option'} onClick={() => {setCategory(name);setShowAllJobs(true);setPublicPage(1);setMobileMenu(false);setOpenMenuSection('')}}><span><Icon size={15}/>{name}</span>{category === name && <Check size={15}/>}</button>)}</div>}
            </div>
            <div className="menu-filter-group">
              <label className="menu-filter-toggle menu-location-toggle"><input type="checkbox" checked={openMenuSection === 'locations'} onChange={e => setOpenMenuSection(e.target.checked ? 'locations' : '')}/><MapPin size={16}/> Location <ChevronDown size={15}/></label>
              {openMenuSection === 'locations' && <div className="menu-filter-options"><button type="button" className={city === 'All Pakistan' ? 'menu-filter-option selected' : 'menu-filter-option'} onClick={() => {setCity('All Pakistan');setShowAllJobs(true);setPublicPage(1);setMobileMenu(false);setOpenMenuSection('')}}><span>All Pakistan</span>{city === 'All Pakistan' && <Check size={15}/>}</button>{locationOptions.map(name => <button type="button" key={name} className={city === name ? 'menu-filter-option selected' : 'menu-filter-option'} onClick={() => {setCity(name);setShowAllJobs(true);setPublicPage(1);setMobileMenu(false);setOpenMenuSection('')}}><span><MapPin size={14}/>{name}</span>{city === name && <Check size={15}/>}</button>)}</div>}
            </div>
            <a href="#how" onClick={() => setMobileMenu(false)}>How it works</a>
            <a href="#career-guide" onClick={event => { event.preventDefault(); setShowCareerGuide(true); setMobileMenu(false); window.setTimeout(() => document.getElementById('career-guide')?.scrollIntoView({behavior:'smooth',block:'start'}), 50) }}>Career guide & blog</a><a href="#jobs" onClick={() => setMobileMenu(false)}>Jobs</a>
            <a href="#contact" onClick={() => setMobileMenu(false)}>Contact</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-person"><img src="https://images.pexels.com/photos/8368032/pexels-photo-8368032.jpeg?auto=compress&cs=tinysrgb&w=1000" alt="Professional woman" /></div>
          <div className="hero-pattern" />
          <div className="container hero-content">
            <div className="hero-copy"><div className="eyebrow"><span /> YOUR NEXT CHAPTER STARTS TODAY</div>
              <h1>{siteSettings.hero_title || <>Pakistan's next big<br/><em>career move starts here.</em></>}</h1>
              <div className="hero-ctas"><a className="hero-primary" href="#jobs">Explore latest jobs <ArrowUpRight size={17}/></a><a className="hero-secondary" href="#categories">Browse categories</a></div>
              <div className="hero-points"><span><ShieldCheck size={16}/> Curated opportunities</span><span><MapPin size={16}/> All Pakistan</span></div>
            </div>
          </div>
        </section>

        <section className="search-wrap container" aria-label="Search jobs">
          <div className="search-panel">
            <div className="search-field"><Search size={20}/><input value={search} onChange={e => {setSearch(e.target.value);setShowAllJobs(true);setVisibleCount(20);setPublicPage(1)}} placeholder="Job title, skill or company" aria-label="Search by job title, skill or company"/></div>
            <button className="search-button" onClick={() => document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}><Search size={18}/> Search jobs</button>
          </div>
          <p className="hero-subtitle-under-search">{siteSettings.hero_subtitle || 'Explore government, private and newspaper vacancies from across Pakistan. Find the right role and take your next step with confidence.'}</p>
          <div className="popular"><b>Popular:</b>{['Government jobs','Teaching','Banking','IT jobs'].map((item,i)=><button key={item} onClick={()=>{setCategory(['Government','Teaching','Banking','IT & Software'][i]);setShowAllJobs(true);setVisibleCount(20);document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}}>{item}</button>)}</div>
        </section>

        <section className="reference-categories">
          <div className="container">
            <div className="reference-section-heading"><span>EXPLORE BY INDUSTRY</span><h2>Popular Job Categories</h2><p>Find opportunities in the fields that match your skills and ambitions.</p></div>
            <div className="reference-category-grid">
              {categories.slice(0,8).map(({name,icon:Icon},index)=><button type="button" className="reference-category" key={name} onClick={()=>{setCategory(name);setShowAllJobs(true);setPublicPage(1);document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}}>
                <span className="reference-category-icon"><Icon size={23}/></span><b>{name}</b><small>{categoryCount(name)} opportunities</small>
              </button>)}
            </div>
          </div>
        </section>
        <section className="jobs-section" id="jobs"><div className="container">
          <div className="section-heading jobs-heading"><div><div className="eyebrow dark">{expiredArchive ? 'PAST OPPORTUNITIES' : 'FRESH OPPORTUNITIES'}</div><h2>{expiredArchive ? 'Expired jobs archive' : showAllJobs || category !== 'All' || city !== 'All Pakistan' ? 'Explore ' : 'Just arrived — '}<em>{expiredArchive ? '' : category !== 'All' ? category : city !== 'All Pakistan' ? city : 'latest jobs'}</em></h2><p>{expiredArchive ? 'The application deadlines for these vacancies have passed. These listings are available for reference only.' : showAllJobs ? 'Browse all matching vacancies. Use the side filters to narrow your search.' : 'Only the 4 newest openings appear here. Browse categories or locations for more.'}</p></div><button className="refresh-btn" onClick={loadJobs} disabled={refreshingJobs}><RefreshCw size={15} className={refreshingJobs?'spin':''}/> {refreshingJobs?'Refreshing…':'Refresh'}</button></div>
          <div className="jobs-browse-layout">
            <div className="job-results">
              <div className="results-toolbar"><div><b>{filteredJobs.length}</b> matching jobs <span>·</span> {showAllJobs?'All matching vacancies':'Latest 4 vacancies'}</div><select value={jobType} onChange={e=>{setJobType(e.target.value);setShowAllJobs(true);setVisibleCount(20);setPublicPage(1)}}><option>All types</option><option>Full time</option><option>Part time</option><option>Contract</option><option>Internship</option><option>Temporary</option></select></div>
              {notice && <div className="notice">{notice}</div>}
              {loading ? <div className="empty-state"><div className="loader"/><b>Finding fresh opportunities...</b></div> : filteredJobs.length ? <><div className="job-list">{shownJobs.map((job)=><article className="job-card" key={job.id}><div className="company-logo">{job.company_logo_url ? <img src={job.company_logo_url} alt={job.company+' logo'}/> : (job.company||'N').slice(0,1).toUpperCase()}</div><div className="job-main"><div className="job-title-row"><h3>{job.title}</h3>{((job.last_date && new Date(job.last_date + 'T23:59:59') < new Date()) || (job.expires_at && new Date(job.expires_at) < new Date()) || job.status === 'expired') && <span className="expired-badge">Expired</span>}{job.is_verified && <span className="verified"><ShieldCheck size={13}/> Verified</span>}</div><p className="company-name">{job.company || 'Employer'} {job.department ? '· '+job.department : ''}</p><div className="job-meta"><span><MapPin size={14}/>{job.city || 'Pakistan'}</span><span><BriefcaseBusiness size={14}/>{(job.job_type||'Full time').replace('_',' ')}</span><span><Clock3 size={14}/>{prettyDate(job.posted_at)}</span></div></div><button className="apply-btn" type="button" onClick={() => openJob(job)}>View job <ArrowUpRight size={16}/></button></article>)}</div>{!expiredArchive && shownJobs.length > 0 && <AdsterraNative/>}</> : <div className="empty-state"><span className="empty-icon"><BriefcaseBusiness size={24}/></span><h3>No matching jobs right now</h3><p>Try another category or location to see more opportunities.</p><button className="outline-btn" onClick={()=>{setSearch('');setCity('All Pakistan');setCategory('All');setJobType('All types');setShowAllJobs(false)}}>Clear filters</button></div>}
              {!loading && filteredJobs.length>4 && !showAllJobs && <button className="view-all-jobs" onClick={()=>{setShowAllJobs(true);setVisibleCount(20)}}>View all {filteredJobs.length} jobs <ArrowUpRight size={17}/></button>}
              {!loading && showAllJobs && filteredJobs.length>publicPageSize && <div className="public-pagination"><span>Page {publicPage} of {publicPageCount} · Showing {shownJobs.length} of {filteredJobs.length}</span><div><button type="button" disabled={publicPage<=1} onClick={()=>{setPublicPage(p=>Math.max(1,p-1));document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}}>← Previous</button><button type="button" disabled={publicPage>=publicPageCount} onClick={()=>{setPublicPage(p=>Math.min(publicPageCount,p+1));document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}}>Next →</button></div></div>}
            </div>
            <div className="sidebar-ad-slot"><AdsterraBanner className="sidebar-banner" adKey="f0893cd9446dd9fc4f2f457191762d27" width={300} height={250}/></div>
          </div>
        </div></section>

        <section className="reference-stats">
          <div className="container reference-stats-grid">
            <div><span><BriefcaseBusiness size={18}/></span><b>{jobs.length.toLocaleString('en-PK')}</b><small>Published vacancies</small></div>
            <div><span>✦</span><b>{publicStats.resumes.toLocaleString('en-PK')}</b><small>Resumes built</small></div>
            <div><span>◎</span><b>{publicStats.visitors.toLocaleString('en-PK')}</b><small>Total visitors</small></div>
            <div><span><Building2 size={18}/></span><b>{new Set(jobs.map(job=>job.company).filter(Boolean)).size.toLocaleString('en-PK')}</b><small>Hiring organizations</small></div>
            <div><span><MapPin size={18}/></span><b>{availableCities.length.toLocaleString('en-PK')}</b><small>Locations covered</small></div>
          </div>
        </section>
        <section className="reference-about" id="about">
          <div className="container reference-about-grid">
            <img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85" alt="Professionals collaborating in a modern workplace" loading="lazy"/>
            <div><span className="reference-kicker">ABOUT NAUKRIGHAR</span><h2>A few words about us</h2><p>NaukriGhar brings government, private and newspaper job opportunities from across Pakistan into one simple place. Explore vacancies by category, discover roles by location and review application details before you apply.</p><p>Our goal is to make the job search clearer, easier to navigate and accessible on mobile and desktop.</p><a href="#jobs" className="reference-green-button">Explore vacancies <ArrowUpRight size={16}/></a></div>
          </div>
        </section>
        <section className="reference-values">
          <div className="container">
            <div className="reference-section-heading"><span>WHY NAUKRIGHAR</span><h2>Your job search, made simpler</h2><p>Useful tools and clear information at every step.</p></div>
            <div className="reference-values-grid">
              <article><span><Search size={23}/></span><h3>Discover opportunities</h3><p>Explore jobs across industries and sectors from one place.</p></article>
              <article><span><MapPin size={23}/></span><h3>Search across Pakistan</h3><p>Find vacancies by city and explore opportunities nationwide.</p></article>
              <article><span><ShieldCheck size={23}/></span><h3>Apply with clarity</h3><p>Review eligibility, deadlines and application instructions before applying.</p></article>
            </div>
          </div>
        </section>
        <section className="reference-employer-cta"><div className="container"><h2>Ready to find your next opportunity?</h2><p>Take the next step with NaukriGhar.</p><a href="#jobs" className="reference-green-button">View all vacancies <ArrowUpRight size={16}/></a></div></section>
        <section className="reference-news">
          <div className="container">
            <div className="reference-section-heading"><span>CAREER RESOURCES</span><h2>Latest career guides</h2><p>Practical tips to help you prepare, apply and grow.</p></div>
            <div className="reference-news-grid">
              <article><img src="https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=700&q=80" alt="Notebook and pen on a desk" loading="lazy"/><div><small>CV & CAREER</small><h3>How to prepare a strong CV</h3><p>Make your experience and skills easy for employers to understand.</p><a href="#career-guide" onClick={event=>{event.preventDefault();setShowCareerGuide(true);window.setTimeout(()=>document.getElementById('career-guide')?.scrollIntoView({behavior:'smooth'}),50)}}>Read career guide <ArrowUpRight size={14}/></a></div></article>
              <article><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=700&q=80" alt="Team collaborating at work" loading="lazy"/><div><small>JOB SEARCH</small><h3>Find the right role for you</h3><p>Use job categories and location filters to focus your search.</p><a href="#jobs">Explore jobs <ArrowUpRight size={14}/></a></div></article>
              <article><img src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=700&q=80" alt="Students studying together" loading="lazy"/><div><small>INTERVIEW TIPS</small><h3>Get ready for your next interview</h3><p>Prepare examples that show your strengths and experience.</p><a href="#career-guide" onClick={event=>{event.preventDefault();setShowCareerGuide(true);window.setTimeout(()=>document.getElementById('career-guide')?.scrollIntoView({behavior:'smooth'}),50)}}>Read career guide <ArrowUpRight size={14}/></a></div></article>
            </div>
            <div className="reference-news-more"><a href="#career-guide" onClick={event=>{event.preventDefault();setShowCareerGuide(true);window.setTimeout(()=>document.getElementById('career-guide')?.scrollIntoView({behavior:'smooth'}),50)}}>View all career tips</a></div>
          </div>
        </section>
        <section className="reference-newsletter"><div className="container"><span>STAY CONNECTED</span><h2>Your next opportunity could be one click away.</h2><p>Visit NaukriGhar regularly to explore fresh vacancies across Pakistan.</p><a href="#jobs" className="reference-green-button">Browse latest jobs <ArrowUpRight size={16}/></a></div></section>
        {selectedJob && <div className="job-modal-backdrop" role="presentation" onClick={event => { if (event.target === event.currentTarget) closeJob() }}>
          <section className="job-modal" role="dialog" aria-modal="true" aria-labelledby="job-modal-title">
            <button className="job-modal-close" type="button" aria-label="Close job details" onClick={() => closeJob()}><X size={20}/></button>
            <div className="job-modal-kicker">JOB DETAILS</div>
            <h2 id="job-modal-title">{selectedJob.title}</h2>
            <p className="job-modal-company">{selectedJob.company || 'Employer'}{selectedJob.department ? ' · ' + selectedJob.department : ''}</p>
            <div className="job-modal-meta">
              <span><MapPin size={15}/>{selectedJob.city || 'Pakistan'}</span>
              <span><BriefcaseBusiness size={15}/>{(selectedJob.job_type || 'full_time').replace(/_/g, ' ')}</span>
              <span><Clock3 size={15}/>{prettyDate(selectedJob.posted_at)}</span>
            </div>
            <div className="job-modal-facts">
              {selectedJob.salary && <div><small>Salary</small><b>{selectedJob.salary}</b></div>}
              {selectedJob.experience && <div><small>Experience</small><b>{selectedJob.experience}</b></div>}
              {selectedJob.qualification && <div><small>Qualification</small><b>{selectedJob.qualification}</b></div>}
              {selectedJob.work_mode && <div><small>Work mode</small><b>{selectedJob.work_mode}</b></div>}
              {selectedJob.last_date && <div><small>Last date to apply</small><b>{prettyDate(selectedJob.last_date)}</b></div>}
            </div>
            {expiredArchive && <div className="expired-notice">The application deadline for this vacancy has passed. This listing is available for reference only.</div>}{selectedJob.description && <div className="job-modal-section"><h3>Job description</h3><p>{selectedJob.description}</p></div>}
            {selectedJob.apply_instructions && <div className="job-modal-section"><h3>How to apply</h3><p>{selectedJob.apply_instructions}</p></div>}
            {selectedJob.source_name && <p className="job-modal-source">Source: {safeExternalUrl(selectedJob.source_url) ? <a href={safeExternalUrl(selectedJob.source_url)} target="_blank" rel="noopener noreferrer">{selectedJob.source_name}</a> : selectedJob.source_name}</p>}
            <div className="job-modal-actions">
              <button className="outline-btn share-job-btn" type="button" onClick={() => shareJob(selectedJob)}><ArrowUpRight size={16}/> More sharing options</button>
              <div className="job-social-share">
                <span>Share directly:</span>
                <a className="social-share-whatsapp" href={`https://wa.me/?text=${encodeURIComponent(getJobShareText(selectedJob) + ' ' + getJobShareUrl(selectedJob))}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                <a className="social-share-facebook" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getJobShareUrl(selectedJob))}`} target="_blank" rel="noopener noreferrer">Facebook</a>
                <a className="social-share-telegram" href={`https://t.me/share/url?url=${encodeURIComponent(getJobShareUrl(selectedJob))}&text=${encodeURIComponent(getJobShareText(selectedJob))}`} target="_blank" rel="noopener noreferrer">Telegram</a>
                <a className="social-share-x" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(getJobShareText(selectedJob))}&url=${encodeURIComponent(getJobShareUrl(selectedJob))}`} target="_blank" rel="noopener noreferrer">X</a>
              </div>
              {shareNotice && <span className="share-job-notice">{shareNotice}</span>}
              {!expiredArchive && safeEmployerApplyUrl(selectedJob.apply_url) && <a className="hero-primary" href={safeEmployerApplyUrl(selectedJob.apply_url)} target="_blank" rel="noopener noreferrer">Apply on employer website <ArrowUpRight size={16}/></a>}
              {!expiredArchive && selectedJob.application_email && <a className="hero-primary" href={'mailto:' + selectedJob.application_email}>Email employer <ArrowUpRight size={16}/></a>}
              {!expiredArchive && selectedJob.contact_phone && <a className="hero-primary" href={'tel:' + selectedJob.contact_phone}>Call employer <ArrowUpRight size={16}/></a>}
              {!expiredArchive && !safeEmployerApplyUrl(selectedJob.apply_url) && !selectedJob.application_email && !selectedJob.contact_phone && <span className="job-modal-no-apply">The employer’s application contact details have not yet been verified.</span>}
              <button className="outline-btn" type="button" onClick={() => closeJob()}>Close details</button>
            </div>
          </section>
        </div>}

        <section className="how-section container" id="how">
          <div className="how-intro"><div className="eyebrow dark">SIMPLE. CLEAR. YOURS.</div><h2>Your next job,<br/><em>in three steps.</em></h2><p>Tap each step to learn how NaukriGhar makes your job search easier.</p></div>
          <div className="steps how-interactive">
            <button type="button" className={activeHowStep===0?'step how-step active':'step how-step'} aria-expanded={activeHowStep===0} onClick={()=>setActiveHowStep(activeHowStep===0?-1:0)}><span>01</span><div><h3>Discover <b>{activeHowStep===0?'−':'+'}</b></h3><p>Search opportunities by role, city and category.</p>{activeHowStep===0&&<div className="how-step-detail">Enter a job title, skill, or company in the search bar. Select a city or browse categories such as Government, Teaching, Banking, and IT to find relevant vacancies.</div>}</div></button>
            <button type="button" className={activeHowStep===1?'step how-step active':'step how-step'} aria-expanded={activeHowStep===1} onClick={()=>setActiveHowStep(activeHowStep===1?-1:1)}><span>02</span><div><h3>Explore <b>{activeHowStep===1?'−':'+'}</b></h3><p>Review job details and find the right fit.</p>{activeHowStep===1&&<div className="how-step-detail">Select “View job” to explore the full details. Review the company, location, qualifications, experience, salary (if provided), application deadline, and how to apply. Always check the deadline and the employer’s original notice.</div>}</div></button>
            <button type="button" className={activeHowStep===2?'step how-step active':'step how-step'} aria-expanded={activeHowStep===2} onClick={()=>setActiveHowStep(activeHowStep===2?-1:2)}><span>03</span><div><h3>Apply <b>{activeHowStep===2?'−':'+'}</b></h3><p>Follow the employer's application instructions.</p>{activeHowStep===2&&<div className="how-step-detail">Use the official application link, email address, or phone number provided in the job details. Keep your CV and documents ready, complete the application carefully, and save your confirmation after submitting. Browsing jobs on NaukriGhar is free; the employer makes all hiring decisions.</div>}</div></button>
          </div>
        </section>
        {showCareerGuide && <section className="career-guide-section container" id="career-guide" aria-label="NaukriGhar career guide and blog">
          <div className="career-guide-card">
            <button className="career-guide-close" type="button" onClick={() => setShowCareerGuide(false)} aria-label="Close career guide"><X size={18}/> Close</button>
            <div className="career-guide-kicker">NAUKRIGHAR CAREER GUIDE · JOB SEEKER TIPS</div>
            <h2>How to Find Your Dream Job in Pakistan</h2>
            <p className="career-guide-lead">Finding the right job takes more than luck. It requires preparation, research, and informed decisions. NaukriGhar helps you discover opportunities and take the next step in your career.</p>
            <div className="career-guide-body">
              <h3>1. Define Your Career Goals</h3><p>First, decide which field you want to work in, such as government, private, teaching, banking, IT, healthcare, or another sector. Consider your education, skills, experience, and preferred city.</p>
              <h3>2. Check Relevant Jobs Regularly</h3><p>Explore vacancies on NaukriGhar by job title, company, city, and category. Do not focus on the title alone. Read the required qualifications, experience, location, and application deadline to find roles that suit you.</p>
              <h3>3. Keep Your CV and Documents Ready</h3><p>Keep your CV updated, clear, and concise. Prepare readable copies of your educational certificates, experience letters, and other required documents. Highlight the skills most relevant to each position.</p>
              <h3>4. Verify Details Before Applying</h3><p>Apply only through the official employer link, email address, or contact details provided in the job notice. Verify that the employer and vacancy are genuine. Never pay an advance fee or share your password, OTP, or banking details to get a job.</p>
              <h3>5. Apply Before the Deadline</h3><p>Do not wait until the last day. Before submitting the form, double-check your spelling, contact number, and attached documents. Save your submission confirmation or reference number.</p>
              <div className="career-guide-note"><b>The NaukriGhar Promise:</b> We help you explore government and private job opportunities across Pakistan in one place. Always refer to the employer’s original advertisement for final eligibility requirements, deadlines, and recruitment details.</div>
              <a className="career-guide-cta" href="#jobs">Explore the Latest Jobs <ArrowUpRight size={16}/></a>
            </div>
          </div>
        </section>}
      </main>
        <section className="faq-section" id="faqs">
          <div className="container">
            <div className="faq-heading"><span>HELP & SUPPORT</span><h2>Frequently Asked <em>Questions</em></h2><p>Quick answers about finding jobs and using NaukriGhar.</p></div>
            <div className="faq-list">
              <details><summary>Is NaukriGhar free to use?</summary><p>Yes. Job seekers can browse job listings and use the NaukriGhar CV builder free of charge.</p><button type="button" className="faq-close" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open') }}>Close</button></details>
              <details><summary>How do I find jobs in my city?</summary><p>Use the job search and city filters to find opportunities by job title, category, or location across Pakistan.</p><button type="button" className="faq-close" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open') }}>Close</button></details>
              <details><summary>How can I apply for a job?</summary><p>Open a job listing, read its eligibility and deadline carefully, then follow the employer's official application link or instructions.</p><button type="button" className="faq-close" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open') }}>Close</button></details>
              <details><summary>Can I create and download my CV?</summary><p>Yes. Open Resume Builder from the footer, enter your details, choose a CV design, build your preview, and use Download PDF or Download Image.</p><button type="button" className="faq-close" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open') }}>Close</button></details>
              <details><summary>Does NaukriGhar guarantee a job?</summary><p>No. NaukriGhar shares job information; hiring decisions are made by the relevant employer. Always verify the original advertisement.</p><button type="button" className="faq-close" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open') }}>Close</button></details>
              <details><summary>How do I report an incorrect or suspicious job?</summary><p>Please email naukrighar@yahoo.com with the job title and its link so our team can review it.</p><button type="button" className="faq-close" onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open') }}>Close</button></details>
            </div>
          </div>
        </section>
      <footer className="site-footer" id="contact"><div className="container footer-main">
        <div className="footer-about"><a className="brand footer-brand" href="/"><span className="brand-mark">N</span><span>Naukri<span>Ghar</span><small>CAREER STARTS HERE</small></span></a><p>{siteSettings.footer_text || 'Job opportunities across Pakistan, all in one place. Take the next step in your career with NaukriGhar.'}</p></div>
        <div className="footer-column"><b>For Job Seekers</b><a href="/resume-builder">Resume Builder</a><a href="#jobs">Find Jobs</a><a href="#how">How it works</a></div>
        <div className="footer-column"><b>For Employers</b><a href="mailto:naukrighar@yahoo.com?subject=Employer%20Enquiry">Contact NaukriGhar</a><b className="footer-subheading">Company</b><a href="#about">About Us</a><a href="#faqs">FAQs & Help</a></div>
        <div className="footer-column"><b>Get In Touch</b><a href="mailto:naukrighar@yahoo.com">naukrighar@yahoo.com</a><b className="footer-subheading">Legal</b><button type="button" className="footer-legal-button" onClick={() => setLegalType('terms')}>Terms & Conditions</button><button type="button" className="footer-legal-button" onClick={() => setLegalType('privacy')}>Privacy Policy</button><button type="button" className="footer-legal-button" onClick={() => setLegalType('disclaimer')}>Disclaimer</button></div>
      </div><div className="container footer-bottom"><span>© {new Date().getFullYear()} NaukriGhar. All rights reserved.</span><span><a href="#about">About NaukriGhar</a></span></div></footer>
      {legalType && <LegalPage type={legalType} onClose={() => setLegalType('')} />}
    </div>
  )
}
import React, { useEffect, useMemo, useState } from 'react'
import { Search, MapPin, BriefcaseBusiness, Clock3, ArrowUpRight, Menu, X, ShieldCheck, Building2, GraduationCap, HeartPulse, Landmark, Code2, Users, RefreshCw } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient'

const categories = [
  { name: 'Government', icon: Landmark },
  { name: 'IT & Software', icon: Code2 },
  { name: 'Teaching', icon: GraduationCap },
  { name: 'Medical', icon: HeartPulse },
  { name: 'Banking', icon: Building2 },
  { name: 'Other', icon: Users },
]
const cities = ['All Pakistan', 'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Peshawar', 'Quetta', 'Multan', 'Faisalabad']

function prettyDate(value) {
  if (!value) return 'Recently posted'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Recently posted' : date.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function App() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('All Pakistan')
  const [category, setCategory] = useState('All')
  const [jobType, setJobType] = useState('All types')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notice, setNotice] = useState('')

  async function loadJobs() {
    setLoading(true)
    setNotice('')
    if (!isSupabaseConfigured) {
      setJobs([])
      setNotice('Website design is ready. Database connection will be enabled during deployment setup.')
      setLoading(false)
      return
    }
    const { data, error } = await supabase.from('jobs')
      .select('id,title,company,city,category,job_type,work_mode,description,last_date,posted_at,is_verified,apply_url,source_name,department,salary,experience,qualification,apply_instructions')
      .eq('status', 'published')
      .order('posted_at', { ascending: false })
      .limit(50)
    if (error) {
      setNotice('Jobs could not be loaded right now. Please try again shortly.')
      setJobs([])
    } else {
      setJobs(data || [])
    }
    setLoading(false)
  }

  useEffect(() => { loadJobs() }, [])

  const filteredJobs = useMemo(() => jobs.filter(job => {
    const haystack = [job.title, job.company, job.city, job.category, job.description].filter(Boolean).join(' ').toLowerCase()
    const matchesSearch = !search || haystack.includes(search.toLowerCase())
    const matchesCity = city === 'All Pakistan' || (job.city || '').toLowerCase() === city.toLowerCase()
    const matchesCategory = category === 'All' || (job.category || '').toLowerCase().includes(category.toLowerCase().replace(' & software', ''))
    const matchesType = jobType === 'All types' || (job.job_type || '').toLowerCase().replace('_', ' ') === jobType.toLowerCase()
    return matchesSearch && matchesCity && matchesCategory && matchesType
  }), [jobs, search, city, category, jobType])

  return (
    <div className="site-shell">
      <div className="topline"><div className="container topline-inner"><span>Pakistan's opportunities, all in one place</span><span className="topline-right">Government <i /> Private <i /> Newspaper jobs</span></div></div>
      <header className="header">
        <div className="container nav">
          <a className="brand" href="#"><span className="brand-mark">N</span><span>Naukri<span>Ghar</span><small>CAREER STARTS HERE</small></span></a>
          <nav className={mobileMenu ? 'nav-links open' : 'nav-links'}>
            <a className="active" href="#jobs" onClick={() => setMobileMenu(false)}>Find Jobs</a>
            <a href="#categories" onClick={() => setMobileMenu(false)}>Categories</a>
            <a href="#how" onClick={() => setMobileMenu(false)}>How it works</a>
          </nav>
          <div className="nav-actions"><a className="employer-link" href="mailto:jobs@naukrighar.pk">For Employers</a><a className="post-btn" href="mailto:jobs@naukrighar.pk?subject=Post%20a%20job">Post a Job <ArrowUpRight size={16}/></a></div>
          <button className="menu-btn" aria-label="Toggle menu" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X/> : <Menu/>}</button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-pattern" />
          <div className="container hero-content">
            <div className="hero-copy"><div className="eyebrow"><span /> YOUR NEXT CHAPTER STARTS TODAY</div>
              <h1>Find a job that<br/><em>moves you forward.</em></h1>
              <p>Discover meaningful opportunities from trusted employers across Pakistan. Your next step starts right here.</p>
              <div className="hero-points"><span><ShieldCheck size={16}/> Verified opportunities</span><span><MapPin size={16}/> Jobs across Pakistan</span></div>
            </div>
            <div className="hero-art" aria-hidden="true"><div className="art-circle circle-one"/><div className="art-circle circle-two"/><div className="art-card"><div className="art-card-top"><span className="art-icon"><BriefcaseBusiness/></span><span className="art-pill">New opportunity</span></div><div className="art-line wide"/><div className="art-line mid"/><div className="art-meta"><span/><span/><span/></div><div className="art-footer"><b>YOUR FUTURE</b><ArrowUpRight/></div></div><div className="floating-note"><span className="note-check">✓</span><span><b>Make your move</b><small>Great things start here</small></span></div></div>
          </div>
        </section>

        <section className="search-wrap container" aria-label="Search jobs">
          <div className="search-panel">
            <div className="search-field"><Search size={20}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Job title, skill or company" aria-label="Search by job title, skill or company"/></div>
            <div className="search-divider"/>
            <div className="select-field"><MapPin size={19}/><select value={city} onChange={e => setCity(e.target.value)} aria-label="Select city">{cities.map(c => <option key={c}>{c}</option>)}</select></div>
            <button className="search-button" onClick={() => document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}><Search size={18}/> Search jobs</button>
          </div>
          <div className="popular"><b>Popular:</b>{['Government jobs','Teaching','Banking','IT jobs'].map((item,i)=><button key={item} onClick={()=>{setCategory(['Government','Teaching','Banking','IT & Software'][i]);document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}}>{item}</button>)}</div>
        </section>

        <section className="section container" id="categories">
          <div className="section-heading"><div><div className="eyebrow dark">EXPLORE OPPORTUNITIES</div><h2>Browse by <em>category</em></h2><p>Find the field that fits your ambition.</p></div><a className="text-link" href="#jobs">Explore all jobs <ArrowUpRight size={16}/></a></div>
          <div className="category-grid">{categories.map(({name,icon:Icon},i)=><button key={name} className={category===name?'category-card selected':'category-card'} onClick={()=>{setCategory(category===name?'All':name);document.getElementById('jobs')?.scrollIntoView({behavior:'smooth'})}}><span className={'category-icon tone-'+i}><Icon size={21}/></span><span><b>{name}</b><small>Explore opportunities</small></span><ArrowUpRight className="category-arrow" size={17}/></button>)}</div>
        </section>

        <section className="jobs-section" id="jobs"><div className="container">
          <div className="section-heading jobs-heading"><div><div className="eyebrow dark">FRESH OPPORTUNITIES</div><h2>Latest <em>jobs</em></h2><p>New openings to help you take the next step.</p></div><button className="refresh-btn" onClick={loadJobs}><RefreshCw size={15}/> Refresh</button></div>
          <div className="filters"><div className="filter-label"><BriefcaseBusiness size={17}/> Filter jobs</div><select value={category} onChange={e=>setCategory(e.target.value)}><option value="All">All categories</option>{categories.map(c=><option key={c.name} value={c.name}>{c.name}</option>)}</select><select value={jobType} onChange={e=>setJobType(e.target.value)}><option>All types</option><option>Full time</option><option>Part time</option><option>Contract</option><option>Internship</option><option>Temporary</option></select><span className="result-count">{filteredJobs.length} opportunities</span></div>
          {notice && <div className="notice">{notice}</div>}
          {loading ? <div className="empty-state"><div className="loader"/><b>Finding opportunities...</b></div> : filteredJobs.length ? <div className="job-list">{filteredJobs.map(job=><article className="job-card" key={job.id}><div className="company-logo">{(job.company_name||'N').slice(0,1).toUpperCase()}</div><div className="job-main"><div className="job-title-row"><h3>{job.title}</h3>{job.is_verified && <span className="verified"><ShieldCheck size={13}/> Verified</span>}</div><p className="company-name">{job.company_name || 'Employer'} {job.department ? '· '+job.department : ''}</p><div className="job-meta"><span><MapPin size={14}/>{job.city || 'Pakistan'}</span><span><BriefcaseBusiness size={14}/>{(job.job_type||'Full time').replace('_',' ')}</span><span><Clock3 size={14}/>{prettyDate(job.posted_at)}</span></div></div><a className="apply-btn" href={job.apply_url || '#'} target={job.apply_url ? '_blank' : undefined} rel="noreferrer">View job <ArrowUpRight size={16}/></a></article>)}</div> : <div className="empty-state"><span className="empty-icon"><BriefcaseBusiness size={24}/></span><h3>Good opportunities are on the way</h3><p>There are no published jobs to show just yet. Please check again soon.</p><button className="outline-btn" onClick={()=>{setSearch('');setCity('All Pakistan');setCategory('All');setJobType('All types')}}>Clear filters</button></div>}
        </div></section>

        <section className="how-section container" id="how"><div className="how-intro"><div className="eyebrow dark">SIMPLE. CLEAR. YOURS.</div><h2>Your next job,<br/><em>in three steps.</em></h2><p>Less searching, more moving forward.</p></div><div className="steps"><div className="step"><span>01</span><div><h3>Discover</h3><p>Search opportunities by role, city and category.</p></div></div><div className="step"><span>02</span><div><h3>Explore</h3><p>Review job details and find the right fit.</p></div></div><div className="step"><span>03</span><div><h3>Apply</h3><p>Follow the employer's application instructions.</p></div></div></div></section>
      </main>
      <footer><div className="container footer-inner"><a className="brand footer-brand" href="#"><span className="brand-mark">N</span><span>Naukri<span>Ghar</span><small>CAREER STARTS HERE</small></span></a><p>Helping Pakistan move forward, one opportunity at a time.</p><span>© {new Date().getFullYear()} NaukriGhar</span></div></footer>
    </div>
  )
}
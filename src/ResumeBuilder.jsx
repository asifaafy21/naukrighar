import React, { useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient'

const emptyResume = {
  fullName:'', title:'', email:'', phone:'', city:'', address:'', linkedin:'', portfolio:'',
  photo:'', summary:'', skills:'', languages:'', certifications:'', projects:'', references:'',
  experience:[{role:'',company:'',duration:'',details:''}],
  education:[{degree:'',institute:'',year:'',details:''}]
}

export default function ResumeBuilder() {
  const [resume,setResume]=useState(emptyResume)
  const [template,setTemplate]=useState('modern')
  const [built,setBuilt]=useState(false)
  const [recorded,setRecorded]=useState(false)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [photoName,setPhotoName]=useState('')
  const update=(key,value)=>{setResume(current=>({...current,[key]:value}));setBuilt(false)}
  const updateItem=(group,index,key,value)=>{setResume(current=>({...current,[group]:current[group].map((item,i)=>i===index?{...item,[key]:value}:item)}));setBuilt(false)}
  const addItem=group=>setResume(current=>({...current,[group]:[...current[group],group==='experience'?{role:'',company:'',duration:'',details:''}:{degree:'',institute:'',year:'',details:''}]}))
  const removeItem=(group,index)=>setResume(current=>({...current,[group]:current[group].filter((_,i)=>i!==index)}))
  function uploadPhoto(event){
    const file=event.target.files?.[0]
    if(!file)return
    if(!file.type.startsWith('image/')||file.size>4*1024*1024){setMessage('4 MB tak JPG, PNG ya WEBP photo upload karein.');event.target.value='';return}
    const reader=new FileReader()
    reader.onload=()=>{update('photo',String(reader.result));setPhotoName(file.name);setMessage('Profile photo add ho gayi.')}
    reader.readAsDataURL(file)
  }
  async function buildResume(){
    if(!resume.fullName.trim()){setMessage('Please apna full name enter karein.');return}
    setBuilt(true);setMessage('Aapka CV preview ready hai.')
    if(!recorded && isSupabaseConfigured){
      setBusy(true)
      const {error}=await supabase.from('resume_builds').insert({})
      if(error)setMessage('CV ban gaya, lekin counter update nahi hua. Internet check karein.')
      else setRecorded(true)
      setBusy(false)
    } else if(!isSupabaseConfigured) setMessage('CV ready hai. Online counter database connection ke baad update hoga.')
  }
  function downloadPdf(){
    if(!built){setMessage('Pehle Build My Resume par click karein.');return}
    window.print()
  }
  async function downloadImage(){
    if(!built){setMessage('Pehle Build My Resume par click karein.');return}
    const node=document.getElementById('resume-preview')
    if(!node)return
    setBusy(true);setMessage('Image tayyar ho rahi hai…')
    try{
      const clone=node.cloneNode(true)
      const originals=[node,...node.querySelectorAll('*')]
      const copies=[clone,...clone.querySelectorAll('*')]
      originals.forEach((element,index)=>{
        const computed=getComputedStyle(element)
        let css=''
        for(let i=0;i<computed.length;i++){const property=computed[i];css+=property+':'+computed.getPropertyValue(property)+';'}
        copies[index].setAttribute('style',css)
      })
      const width=Math.max(node.scrollWidth,850),height=Math.max(node.scrollHeight,1100)
      clone.setAttribute('xmlns','http://www.w3.org/1999/xhtml')
      const markup=new XMLSerializer().serializeToString(clone)
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><foreignObject width="100%" height="100%">'+markup+'</foreignObject></svg>'
      const blob=new Blob([svg],{type:'image/svg+xml;charset=utf-8'})
      const url=URL.createObjectURL(blob)
      const image=new Image()
      image.onload=()=>{
        const canvas=document.createElement('canvas');canvas.width=width*2;canvas.height=height*2
        const context=canvas.getContext('2d');context.scale(2,2);context.fillStyle='#ffffff';context.fillRect(0,0,width,height);context.drawImage(image,0,0,width,height)
        URL.revokeObjectURL(url)
        canvas.toBlob(file=>{
          if(!file){setMessage('Image export nahi ho saki. PDF option try karein.');setBusy(false);return}
          const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=(resume.fullName||'NaukriGhar-CV').trim().replace(/[^a-z0-9]+/gi,'-')+'.png';link.click();URL.revokeObjectURL(link.href);setMessage('CV image download ho gayi.');setBusy(false)
        },'image/png')
      }
      image.onerror=()=>{URL.revokeObjectURL(url);setMessage('Image export is browser mein support nahi hui. PDF option try karein.');setBusy(false)}
      image.src=url
    }catch(error){setMessage('Image export nahi ho saki. PDF option try karein.');setBusy(false)}
  }
  const lines=value=>String(value||'').split('\n').map(item=>item.trim()).filter(Boolean)
  return <div className="resume-builder-page">
    <header className="resume-builder-top"><a className="resume-back" href="/">← Back to NaukriGhar</a><a className="brand" href="/"><span className="brand-mark">N</span><span>Naukri<span>Ghar</span><small>FREE RESUME BUILDER</small></span></a></header>
    <main className="resume-builder-main">
      <div className="resume-builder-heading"><span>NAUKRIGHAR CAREER TOOL</span><h1>Build your professional CV</h1><p>Apni details fill karein, live preview dekhein aur free mein PDF ya image download karein.</p></div>
      {message&&<div className="resume-message" role="status">{message}</div>}
      <div className="resume-builder-layout">
        <section className="resume-form-panel">
          <div className="resume-form-title"><h2>Your information</h2><span>All fields optional hain, name zaroori hai.</span></div>
          <div className="resume-form-grid">
            <label className="resume-field resume-field-wide">Full name<input value={resume.fullName} onChange={e=>update('fullName',e.target.value)} placeholder="e.g. Muhammad Asif" /></label>
            <label className="resume-field resume-field-wide">Professional title<input value={resume.title} onChange={e=>update('title',e.target.value)} placeholder="e.g. Accountant / Software Engineer" /></label>
            <label className="resume-field">Email<input type="email" value={resume.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com"/></label>
            <label className="resume-field">Phone<input value={resume.phone} onChange={e=>update('phone',e.target.value)} placeholder="+92 3XX XXXXXXX"/></label>
            <label className="resume-field">City / Country<input value={resume.city} onChange={e=>update('city',e.target.value)} placeholder="Karachi, Pakistan"/></label>
            <label className="resume-field">Address<input value={resume.address} onChange={e=>update('address',e.target.value)} placeholder="Area, city (optional)"/></label>
            <label className="resume-field">LinkedIn<input value={resume.linkedin} onChange={e=>update('linkedin',e.target.value)} placeholder="linkedin.com/in/yourname"/></label>
            <label className="resume-field">Portfolio / Website<input value={resume.portfolio} onChange={e=>update('portfolio',e.target.value)} placeholder="yourwebsite.com"/></label>
            <label className="resume-field resume-field-wide">Profile photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadPhoto}/>{photoName&&<small>{photoName}</small>}</label>
            <label className="resume-field resume-field-wide">Professional summary<textarea rows="4" value={resume.summary} onChange={e=>update('summary',e.target.value)} placeholder="Apne experience, strengths aur career goals ka short introduction likhein."/></label>
          </div>
          <div className="resume-section-editor"><div className="resume-form-title"><h3>Work experience</h3><button type="button" onClick={()=>addItem('experience')}>+ Add experience</button></div>
            {resume.experience.map((item,index)=><div className="resume-repeat-card" key={index}><b>Experience {index+1}</b>{resume.experience.length>1&&<button type="button" className="resume-remove" onClick={()=>removeItem('experience',index)}>Remove</button>}<div className="resume-form-grid"><label className="resume-field">Job title<input value={item.role} onChange={e=>updateItem('experience',index,'role',e.target.value)} placeholder="Job title"/></label><label className="resume-field">Company<input value={item.company} onChange={e=>updateItem('experience',index,'company',e.target.value)} placeholder="Company name"/></label><label className="resume-field resume-field-wide">Duration<input value={item.duration} onChange={e=>updateItem('experience',index,'duration',e.target.value)} placeholder="Jan 2022 – Present"/></label><label className="resume-field resume-field-wide">Responsibilities / achievements<textarea rows="3" value={item.details} onChange={e=>updateItem('experience',index,'details',e.target.value)} placeholder="Your main duties and achievements"/></label></div></div>)}
          </div>
          <div className="resume-section-editor"><div className="resume-form-title"><h3>Education</h3><button type="button" onClick={()=>addItem('education')}>+ Add education</button></div>
            {resume.education.map((item,index)=><div className="resume-repeat-card" key={index}><b>Education {index+1}</b>{resume.education.length>1&&<button type="button" className="resume-remove" onClick={()=>removeItem('education',index)}>Remove</button>}<div className="resume-form-grid"><label className="resume-field">Degree / Qualification<input value={item.degree} onChange={e=>updateItem('education',index,'degree',e.target.value)} placeholder="BS Computer Science"/></label><label className="resume-field">Institute<input value={item.institute} onChange={e=>updateItem('education',index,'institute',e.target.value)} placeholder="University / College"/></label><label className="resume-field">Year<input value={item.year} onChange={e=>updateItem('education',index,'year',e.target.value)} placeholder="2024"/></label><label className="resume-field">Details / grade<input value={item.details} onChange={e=>updateItem('education',index,'details',e.target.value)} placeholder="CGPA, marks (optional)"/></label></div></div>)}
          </div>
          <div className="resume-section-editor"><div className="resume-form-title"><h3>Additional details</h3><span>Comma ya new line se separate karein.</span></div><div className="resume-form-grid">
            <label className="resume-field resume-field-wide">Skills<textarea rows="3" value={resume.skills} onChange={e=>update('skills',e.target.value)} placeholder="Communication, MS Office, Teamwork, Python"/></label>
            <label className="resume-field resume-field-wide">Languages<textarea rows="2" value={resume.languages} onChange={e=>update('languages',e.target.value)} placeholder="Urdu (Native), English (Fluent)"/></label>
            <label className="resume-field resume-field-wide">Certifications<textarea rows="2" value={resume.certifications} onChange={e=>update('certifications',e.target.value)} placeholder="Course / certificate name and year"/></label>
            <label className="resume-field resume-field-wide">Projects<textarea rows="3" value={resume.projects} onChange={e=>update('projects',e.target.value)} placeholder="Project name — what you achieved"/></label>
            <label className="resume-field resume-field-wide">References<textarea rows="2" value={resume.references} onChange={e=>update('references',e.target.value)} placeholder="Available upon request, or add reference details"/></label>
          </div></div>
          <div className="resume-template-picker"><label>CV design</label><select value={template} onChange={e=>{setTemplate(e.target.value);setBuilt(false)}}><option value="modern">Modern</option><option value="classic">Classic</option><option value="simple">Simple</option></select></div>
          <button className="resume-build-button" type="button" onClick={buildResume} disabled={busy}>{busy?'Please wait…':'Build My Resume'}</button>
          <p className="resume-privacy-note">Aapki CV ki personal details is form se kisi employer ko send nahi hotin. Download aapke device par hota hai.</p>
        </section>
        <section className="resume-preview-panel"><div className="resume-preview-toolbar"><h2>Live CV preview</h2><span>{built?'Ready to download':'Preview updates as you type'}</span></div>
          <article id="resume-preview" className={'resume-paper resume-template-'+template}>
            <div className="resume-paper-header">{resume.photo&&<img className="resume-profile-photo" src={resume.photo} alt="Profile"/>}<div><h1>{resume.fullName||'Your Full Name'}</h1><h2>{resume.title||'Professional Title'}</h2><p>{[resume.email,resume.phone,resume.city,resume.address,resume.linkedin,resume.portfolio].filter(Boolean).join('  |  ')||'Email · Phone · City · LinkedIn'}</p></div></div>
            {resume.summary&&<section><h3>Professional Summary</h3><p>{resume.summary}</p></section>}
            {resume.experience.some(x=>x.role||x.company||x.details)&&<section><h3>Work Experience</h3>{resume.experience.filter(x=>x.role||x.company||x.details).map((x,i)=><div className="resume-preview-entry" key={i}><b>{x.role||x.company}</b><span>{[x.company,x.duration].filter(Boolean).join(' · ')}</span>{x.details&&<p>{x.details}</p>}</div>)}</section>}
            {resume.education.some(x=>x.degree||x.institute||x.details)&&<section><h3>Education</h3>{resume.education.filter(x=>x.degree||x.institute||x.details).map((x,i)=><div className="resume-preview-entry" key={i}><b>{x.degree||x.institute}</b><span>{[x.institute,x.year,x.details].filter(Boolean).join(' · ')}</span></div>)}</section>}
            {resume.skills&&<section><h3>Skills</h3><p>{lines(resume.skills).join(' · ')}</p></section>}
            {resume.languages&&<section><h3>Languages</h3><p>{lines(resume.languages).join(' · ')}</p></section>}
            {resume.certifications&&<section><h3>Certifications</h3>{lines(resume.certifications).map((x,i)=><p key={i}>{x}</p>)}</section>}
            {resume.projects&&<section><h3>Projects</h3>{lines(resume.projects).map((x,i)=><p key={i}>{x}</p>)}</section>}
            {resume.references&&<section><h3>References</h3><p>{resume.references}</p></section>}
            {!resume.summary&&!resume.experience.some(x=>x.role||x.company||x.details)&&!resume.education.some(x=>x.degree||x.institute)&&!resume.skills&&!resume.languages&&!resume.certifications&&!resume.projects&&!resume.references&&<div className="resume-preview-empty">Your professional CV will appear here as you fill in your details.</div>}
            <div className="resume-paper-footer">Created with NaukriGhar Resume Builder</div>
          </article>
          <div className="resume-download-actions"><button type="button" onClick={downloadPdf} disabled={!built}>Download PDF</button><button type="button" onClick={downloadImage} disabled={!built||busy}>Download Image</button></div>
          <p className="resume-download-hint">PDF button browser ke print/save screen ko kholta hai. Wahan “Save as PDF” select karein.</p>
        </section>
      </div>
    </main>
  </div>
}

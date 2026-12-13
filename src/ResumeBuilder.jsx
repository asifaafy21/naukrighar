import React, { useState } from 'react'
import { X } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient'

const emptyResume = {
  fullName:'', title:'', email:'', phone:'', city:'', address:'', linkedin:'', portfolio:'',
  photo:'', summary:'', skills:'', languages:'', certifications:'', projects:'', references:'',
  experience:[{role:'',company:'',duration:'',details:''}],
  education:[{degree:'',institute:'',year:'',details:''}]
}

export default function ResumeBuilder({ onClose = () => { window.location.href = '/' }, onBuildRecorded = () => {} }) {
  const [resume,setResume]=useState(emptyResume)
  const [template,setTemplate]=useState('modern')
  const [accentColor,setAccentColor]=useState('#13845f')
  const [built,setBuilt]=useState(false)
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
    if(!file.type.startsWith('image/')||file.size>4*1024*1024){setMessage('Upload a JPG, PNG, or WEBP photo (maximum 4 MB).');event.target.value='';return}
    const reader=new FileReader()
    reader.onload=()=>{update('photo',String(reader.result));setPhotoName(file.name);setMessage('Profile photo added.')}
    reader.readAsDataURL(file)
  }
  async function buildResume(){
    if(!resume.fullName.trim()){setMessage('Please enter your full name.');return}
    setBuilt(true);setMessage('Your CV preview is ready.')
    if(!isSupabaseConfigured){setMessage('Your CV is ready, but the online build counter is unavailable right now.');return}
    setBusy(true)
    const {error}=await supabase.from('resume_builds').insert({})
    if(error)setMessage('Your CV is ready, but its build count could not be saved. Please try again when connected.')
    else {setMessage('Your CV is ready. Build count updated.');onBuildRecorded?.()}
    setBusy(false)
  }
  function downloadPdf(){
    if(!built){setMessage('Please select Build My Resume first.');return}
    try{
      const clean=value=>String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/·/g,' | ').replace(/[^\x20-\x7E]/g,'')
      const wrap=(value,max=88)=>{const words=clean(value).split(/\s+/);const out=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(next.length>max&&line){out.push(line);line=word}else line=next}if(line)out.push(line);return out}
      const rows=[]
      const add=(value,kind='body')=>{wrap(value).forEach(line=>rows.push({text:line,kind}))}
      add(resume.fullName||'Your Full Name','name')
      if(resume.title)add(resume.title,'subtitle')
      const contact=[resume.email,resume.phone,resume.city,resume.address,resume.linkedin,resume.portfolio].filter(Boolean).join(' | ')
      if(contact)add(contact,'small')
      const section=(heading,values)=>{const valid=(values||[]).filter(Boolean);if(!valid.length)return;rows.push({text:'',kind:'gap'});add(heading.toUpperCase(),'heading');valid.forEach(value=>add(value))}
      section('Professional Summary',[resume.summary])
      section('Work Experience',resume.experience.filter(x=>x.role||x.company||x.details).map(x=>[x.role,[x.company,x.duration].filter(Boolean).join(' | '),x.details].filter(Boolean).join(' - ')))
      section('Education',resume.education.filter(x=>x.degree||x.institute||x.details).map(x=>[x.degree,[x.institute,x.year,x.details].filter(Boolean).join(' | ')].filter(Boolean).join(' - ')))
      section('Skills',[resume.skills])
      section('Languages',[resume.languages])
      section('Certifications',[resume.certifications])
      section('Projects',[resume.projects])
      section('References',[resume.references])
      const pageRows=[];let page=[]
      rows.forEach(row=>{if(page.length>=42){pageRows.push(page);page=[]}page.push(row)})
      if(page.length||!pageRows.length)pageRows.push(page)
      const esc=value=>value.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')
      const objects=[]
      objects[1]='<< /Type /Catalog /Pages 2 0 R >>'
      objects[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
      objects[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
      const pageRefs=[]
      pageRows.forEach((items,index)=>{
        const pageId=5+index*2, contentId=pageId+1;pageRefs.push(pageId+' 0 R')
        const rgb=(hex)=>{const value=hex.replace('#','');return [0,2,4].map(i=>(parseInt(value.slice(i,i+2),16)/255).toFixed(3)).join(' ')}
        const accentRgb=rgb(accentColor)
        let stream=accentRgb+' rg 48 798 499 5 re f\n'
        let y=770
        items.forEach(row=>{
          if(row.kind==='gap'){y-=9;return}
          const size=row.kind==='name'?22:row.kind==='subtitle'?12:row.kind==='heading'?11:row.kind==='small'?8.5:9.5
          const font=row.kind==='name'||row.kind==='heading'?'F2':'F1'
          const color=row.kind==='heading'?accentRgb:row.kind==='small'?'0.35 0.39 0.45':'0.12 0.16 0.23'
          stream+=color+' rg BT /'+font+' '+size+' Tf 1 0 0 1 50 '+y+' Tm ('+esc(row.text)+') Tj ET\n'
          y-=row.kind==='name'?31:row.kind==='heading'?19:row.kind==='small'?14:16
        })
        stream+='0.45 0.48 0.54 rg BT /F1 7 Tf 1 0 0 1 50 25 Tm (Created with NaukriGhar Resume Builder) Tj ET\n'
        objects[pageId]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+contentId+' 0 R >>'
        objects[contentId]='<< /Length '+new TextEncoder().encode(stream).length+' >>\nstream\n'+stream+'endstream'
      })
      objects[2]='<< /Type /Pages /Kids ['+pageRefs.join(' ')+'] /Count '+pageRows.length+' >>'
      let pdf='%PDF-1.4\n% NaukriGhar CV\n';const offsets=[0]
      for(let i=1;i<objects.length;i++){offsets[i]=new TextEncoder().encode(pdf).length;pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'}
      const xref=new TextEncoder().encode(pdf).length
      pdf+='xref\n0 '+objects.length+'\n0000000000 65535 f \n'
      for(let i=1;i<objects.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n'
      pdf+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF'
      const blob=new Blob([pdf],{type:'application/pdf'});const url=URL.createObjectURL(blob)
      const link=document.createElement('a');link.href=url;link.download=(resume.fullName||'NaukriGhar-CV').trim().replace(/[^a-z0-9]+/gi,'-')+'.pdf'
      document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),5000)
      setMessage('Your PDF CV has been downloaded.')
    }catch(error){console.error('CV PDF export failed:',error);setMessage('The PDF could not be created. Please try again.')}
  }
  async function downloadImage(){
    if(!built){setMessage('Please select Build My Resume first.');return}
    setBusy(true);setMessage('Preparing your CV image…')
    try{
      const escapeXml=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')
      const accent=accentColor
      const elements=[];let y=68
      const text=(value,x=54,size=14,weight=400,color='#344054')=>{elements.push('<text x="'+x+'" y="'+y+'" font-family="Arial,Helvetica,sans-serif" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+escapeXml(value)+'</text>');y+=size+9}
      const paragraph=value=>{const words=String(value||'').split(/\s+/);let line='';for(const word of words){const next=line?line+' '+word:word;if(next.length>105&&line){text(line,54,13,400,'#48566a');line=word}else line=next}if(line)text(line,54,13,400,'#48566a');y+=5}
      const section=(heading,bodyLines)=>{if(!bodyLines||!bodyLines.length)return;y+=14;text(heading.toUpperCase(),54,13,700,accent);elements.push('<line x1="54" y1="'+(y-5)+'" x2="796" y2="'+(y-5)+'" stroke="'+accent+'" stroke-width="1"/>');y+=8;bodyLines.forEach(line=>paragraph(line))}
      if(resume.photo&&resume.photo.startsWith('data:image/'))elements.push('<image href="'+escapeXml(resume.photo)+'" x="690" y="36" width="105" height="118" preserveAspectRatio="xMidYMid slice"/>')
      text(resume.fullName||'Your Full Name',54,30,700,'#17223a')
      if(resume.title)text(resume.title,54,15,700,accent)
      const contact=[resume.email,resume.phone,resume.city,resume.address,resume.linkedin,resume.portfolio].filter(Boolean).join('  |  ')
      if(contact)paragraph(contact)
      if(resume.summary)section('Professional Summary',[resume.summary])
      const experience=resume.experience.filter(x=>x.role||x.company||x.details).map(x=>[x.role||x.company,[x.company,x.duration].filter(Boolean).join(' · '),x.details].filter(Boolean).join(' — '))
      section('Work Experience',experience)
      const education=resume.education.filter(x=>x.degree||x.institute||x.details).map(x=>[x.degree||x.institute,[x.institute,x.year,x.details].filter(Boolean).join(' · ')].filter(Boolean).join(' — '))
      section('Education',education)
      if(resume.skills)section('Skills',[String(resume.skills).split('\n').filter(Boolean).join(' · ')])
      if(resume.languages)section('Languages',[String(resume.languages).split('\n').filter(Boolean).join(' · ')])
      if(resume.certifications)section('Certifications',String(resume.certifications).split('\n').filter(Boolean))
      if(resume.projects)section('Projects',String(resume.projects).split('\n').filter(Boolean))
      if(resume.references)section('References',[resume.references])
      const height=Math.max(y+60,850)
      const svg='<svg xmlns="http://www.w3.org/2000/svg" width="850" height="'+height+'" viewBox="0 0 850 '+height+'"><rect width="850" height="100%" fill="#ffffff"/><rect x="0" y="0" width="850" height="12" fill="'+accent+'"/>'+elements.join('')+'<text x="54" y="'+(height-24)+'" font-family="Arial,Helvetica,sans-serif" font-size="9" fill="#98a2b3">Created with NaukriGhar Resume Builder</text></svg>'
      const file=new Blob([svg],{type:'image/svg+xml;charset=utf-8'});const url=URL.createObjectURL(file)
      const link=document.createElement('a');link.href=url;link.download=(resume.fullName||'NaukriGhar-CV').trim().replace(/[^a-z0-9]+/gi,'-')+'.svg'
      document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),5000)
      setMessage('Your CV image has been downloaded as an SVG image. For a PDF, select Download PDF.')
    }catch(error){console.error('CV SVG export failed:',error);setMessage('The CV image could not be downloaded. Please use Download PDF and select Save as PDF.')}
    finally{setBusy(false)}
  }
  const lines=value=>String(value||'').split('\n').map(item=>item.trim()).filter(Boolean)
  return <div className="resume-modal-overlay" role="dialog" aria-modal="true" aria-label="Build your CV"><section className="resume-modal-sheet">
    <header className="resume-modal-top"><div><span>NAUKRIGHAR CAREER TOOL</span><h2>Build your CV</h2></div><button type="button" className="resume-modal-close" onClick={onClose}><X size={20}/> Close</button></header>
    <main className="resume-builder-main">
      <div className="resume-builder-heading"><span>NAUKRIGHAR CAREER TOOL</span><h1>Build your professional CV</h1><p>Enter your details, preview your CV, and download it as a PDF or image for free.</p></div>
      {message&&<div className="resume-message" role="status">{message}</div>}
      <div className="resume-builder-layout">
        <section className="resume-form-panel">
          <div className="resume-form-title"><h2>Your information</h2><span>All fields are optional, but your name is required.</span></div>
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
            <label className="resume-field resume-field-wide">Professional summary<textarea rows="4" value={resume.summary} onChange={e=>update('summary',e.target.value)} placeholder="Write a brief introduction highlighting your experience, strengths, and career goals."/></label>
          </div>
          <div className="resume-section-editor"><div className="resume-form-title"><h3>Work Experience</h3><button type="button" onClick={()=>addItem('experience')}>+ Add another role</button></div>
            <div className="resume-repeat-card resume-single-section">{resume.experience.map((item,index)=><div className="resume-repeat-entry" key={index}><b>Experience {index+1}</b>{resume.experience.length>1&&<button type="button" className="resume-remove" onClick={()=>removeItem('experience',index)}>Remove</button>}<div className="resume-form-grid"><label className="resume-field">Job title<input value={item.role} onChange={e=>updateItem('experience',index,'role',e.target.value)} placeholder="Job title"/></label><label className="resume-field">Company<input value={item.company} onChange={e=>updateItem('experience',index,'company',e.target.value)} placeholder="Company name"/></label><label className="resume-field resume-field-wide">Duration<input value={item.duration} onChange={e=>updateItem('experience',index,'duration',e.target.value)} placeholder="Jan 2022 – Present"/></label><label className="resume-field resume-field-wide">Responsibilities / achievements<textarea rows="3" value={item.details} onChange={e=>updateItem('experience',index,'details',e.target.value)} placeholder="Describe your work and achievements"/></label></div></div>)}</div>
          </div>
          <div className="resume-section-editor"><div className="resume-form-title"><h3>Education</h3><button type="button" onClick={()=>addItem('education')}>+ Add another qualification</button></div>
            <div className="resume-repeat-card resume-single-section">{resume.education.map((item,index)=><div className="resume-repeat-entry" key={index}><b>Education {index+1}</b>{resume.education.length>1&&<button type="button" className="resume-remove" onClick={()=>removeItem('education',index)}>Remove</button>}<div className="resume-form-grid"><label className="resume-field">Degree / Qualification<input value={item.degree} onChange={e=>updateItem('education',index,'degree',e.target.value)} placeholder="BS Computer Science"/></label><label className="resume-field">Institute<input value={item.institute} onChange={e=>updateItem('education',index,'institute',e.target.value)} placeholder="University / College"/></label><label className="resume-field">Year<input value={item.year} onChange={e=>updateItem('education',index,'year',e.target.value)} placeholder="2024"/></label><label className="resume-field">Details / grade<input value={item.details} onChange={e=>updateItem('education',index,'details',e.target.value)} placeholder="CGPA, marks (optional)"/></label></div></div>)}</div>
          </div>
          <div className="resume-section-editor"><div className="resume-form-title"><h3>Additional details</h3><span>Separate entries with commas or line breaks.</span></div><div className="resume-form-grid">
            <label className="resume-field resume-field-wide">Skills<textarea rows="3" value={resume.skills} onChange={e=>update('skills',e.target.value)} placeholder="Communication, MS Office, Teamwork, Python"/></label>
            <label className="resume-field resume-field-wide">Languages<textarea rows="2" value={resume.languages} onChange={e=>update('languages',e.target.value)} placeholder="Urdu (Native), English (Fluent)"/></label>
            <label className="resume-field resume-field-wide">Certifications<textarea rows="2" value={resume.certifications} onChange={e=>update('certifications',e.target.value)} placeholder="Course / certificate name and year"/></label>
            <label className="resume-field resume-field-wide">Projects<textarea rows="3" value={resume.projects} onChange={e=>update('projects',e.target.value)} placeholder="Project name — what you achieved"/></label>
            <label className="resume-field resume-field-wide">References<textarea rows="2" value={resume.references} onChange={e=>update('references',e.target.value)} placeholder="Available upon request, or add reference details"/></label>
          </div></div>
          <div className="resume-customization"><div className="resume-template-picker"><label htmlFor="cv-design">Choose CV design</label><select id="cv-design" value={template} onChange={e=>{setTemplate(e.target.value);setBuilt(false)}}><option value="modern">Modern</option><option value="classic">Classic</option><option value="simple">Minimal</option></select></div><label className="resume-color-picker">Choose CV color<input type="color" value={accentColor} onChange={e=>{setAccentColor(e.target.value);setBuilt(false)}}/><span>{accentColor.toUpperCase()}</span></label></div>
          <button className="resume-build-button" type="button" onClick={buildResume} disabled={busy}>{busy?'Please wait…':'Build My Resume'}</button>
          <p className="resume-privacy-note">Your personal CV details are not sent to any employer through this form. Your download is saved on your device.</p>
        </section>
        <section className="resume-preview-panel"><div className="resume-preview-toolbar"><h2>Live CV preview</h2><span>{built?'Ready to download':'Preview updates as you type'}</span></div>
          <article id="resume-preview" style={{'--resume-accent':accentColor}} className={'resume-paper resume-template-'+template}>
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
          <div className="resume-download-actions"><button type="button" onClick={downloadPdf} disabled={!built}>Download PDF</button><button type="button" onClick={downloadImage} disabled={!built||busy}>Download Image (SVG)</button></div>
          <p className="resume-download-hint">Your PDF downloads directly to your device. No print screen is required.</p>
        </section>
      </div>
    </main>
    </section>
  </div>
}

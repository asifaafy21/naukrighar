import React from 'react'
import { ArrowLeft, ShieldCheck, FileText, AlertTriangle, X } from 'lucide-react'

const pages = {
  terms: {
    icon: FileText,
    eyebrow: 'PLEASE READ BEFORE USING THE WEBSITE',
    title: 'Terms & Conditions',
    intro: 'These terms explain the basic rules for using NaukriGhar. By accessing or using this website, you agree to follow them. If you do not agree, please stop using the website.',
    sections: [
      ['1. About NaukriGhar', 'NaukriGhar is a job-information platform that helps visitors discover job notices and opportunities from different sectors and locations in Pakistan. We may provide links to an employer’s or another publisher’s website. Unless a listing clearly says otherwise, NaukriGhar is not the employer and does not make hiring decisions.'],
      ['2. Use of the website', 'Use the website only for lawful, personal job-search and career purposes. Do not attempt to disrupt the website, access restricted areas without permission, upload harmful code, misuse contact details, or submit false, misleading, abusive, or unlawful material.'],
      ['3. Job listings and applications', 'Read each vacancy carefully and verify its details, eligibility, deadline, and application method from the original employer advertisement before applying. Job information can change or become outdated. NaukriGhar does not guarantee that a listing is current, that an employer will contact you, or that an application will result in an interview or job. Applications are handled by the relevant employer or external platform.'],
      ['4. Fees and payments', 'Browsing job listings on NaukriGhar is free. NaukriGhar does not ask job seekers to pay us to secure employment. Be cautious of anyone requesting money, passwords, one-time codes, or banking details in exchange for a job. Any fee requested by an outside party should be independently verified with the official employer.'],
      ['5. CV builder', 'The CV builder lets you prepare and download a CV using information you enter. You are responsible for checking that your details are accurate and for keeping your downloaded CV secure. The CV builder does not submit your CV to employers on your behalf.'],
      ['6. Third-party websites', 'Links to employer websites and other third-party services are provided for convenience. Those websites have their own terms, privacy practices, and content. NaukriGhar does not control or endorse every third-party page and is not responsible for its availability or actions.'],
      ['7. Intellectual property', 'Unless otherwise stated, NaukriGhar branding, website design, and original website content belong to their respective owners. You may not copy, republish, or commercially exploit them without permission. Employer names, logos, and vacancy material remain the property of their respective owners.'],
      ['8. Availability and changes', 'We may update, suspend, or remove website features or listings at any time. We aim to keep the website available but do not promise uninterrupted or error-free access. We may revise these terms by publishing an updated version on this page.'],
      ['9. Limitation and contact', 'To the extent permitted by applicable law, NaukriGhar is not responsible for losses arising from reliance on an unverified listing, an employer’s recruitment process, or a third-party website. Nothing in these terms excludes rights that cannot legally be excluded. For questions, contact naukrighar@yahoo.com.']
    ]
  },
  privacy: {
    icon: ShieldCheck,
    eyebrow: 'HOW WEBSITE INFORMATION IS HANDLED',
    title: 'Privacy Policy',
    intro: 'This page describes the information NaukriGhar may handle when you visit the website or use its tools, and the choices you have.',
    sections: [
      ['1. Information you enter', 'The CV builder asks for details such as your name, contact information, education, work history, skills, and an optional photo. The CV details and photo are used in your browser to prepare the preview and download. They are not sent to an employer by the CV builder. Please avoid entering information you do not want included in your CV.'],
      ['2. CV builder usage count', 'When the CV builder is used and the database connection is available, the website may send a simple usage record to its database to update the public resume-build counter. The CV contents and personal details are not included in that counter record.'],
      ['3. Website visit information', 'To understand general website usage, NaukriGhar may record a visit identifier, visit date, and page path in its database. The website hosting provider and technical services may also process standard connection information, such as IP address and browser details, as part of delivering and securing the website.'],
      ['4. Admin and job information', 'The website uses Supabase services for database and secure administrator sign-in. Administrator account information and job-management data are processed to operate the site. Job listings may include information supplied by employers or collected from publicly available notices.'],
      ['5. Cookies and browser storage', 'The website or its hosting and service providers may use essential browser storage or similar technologies for functionality, security, and session handling. Your browser settings can help you manage cookies and site data, although blocking them may affect some features.'],
      ['6. Sharing and external links', 'NaukriGhar does not sell your CV details. We do not send CV-builder entries to employers. If you follow an application link, contact an employer, or visit another website, that third party handles the information you provide under its own privacy policy. We may disclose information if required by law or where necessary to protect the website and its users.'],
      ['7. Data security and retention', 'We use the technical services available to us to protect website information, but no website or online transmission can be guaranteed completely secure. Information may be retained for as long as needed for website operation, security, legal obligations, or the purpose for which it was collected.'],
      ['8. Your choices and contact', 'You can choose not to enter personal information in the CV builder and can clear browser data using your browser settings. For privacy questions or a request about information handled by NaukriGhar, email naukrighar@yahoo.com and describe your request. We may need to verify your identity before responding.'],
      ['9. Policy updates', 'We may update this policy when website features or practices change. The latest version will be published on this page.']
    ]
  },
  disclaimer: {
    icon: AlertTriangle,
    eyebrow: 'IMPORTANT INFORMATION FOR JOB SEEKERS',
    title: 'Disclaimer',
    intro: 'Please use NaukriGhar as a job-discovery aid, and verify important information directly with the relevant employer before taking action.',
    sections: [
      ['Job information', 'We try to present useful job information, but vacancies, deadlines, eligibility criteria, salaries, and application procedures may change without notice. NaukriGhar does not guarantee that every listing is complete, accurate, current, or still open. The employer’s original advertisement and official website are the final sources for recruitment details.'],
      ['No recruitment guarantee', 'NaukriGhar is an information platform and does not guarantee employment, interviews, shortlisting, or selection. Hiring decisions, eligibility checks, interviews, and offers are the responsibility of the relevant employer.'],
      ['Fraud prevention', 'Never pay an unknown person or unofficial agent to obtain a job. Do not share your password, OTP, bank PIN, or sensitive financial information. Verify the employer and application link independently, especially when a message promises guaranteed selection or asks for an advance payment.'],
      ['External links', 'Some listings may link to employer websites or other third-party services. NaukriGhar does not control those websites and is not responsible for their content, privacy practices, security, or availability.'],
      ['CV tool', 'The CV builder is provided as a convenience. Review your CV before downloading or sharing it. You are responsible for the information you enter and for deciding with whom you share the downloaded file.'],
      ['Contact', 'If you notice a suspicious or incorrect listing, email naukrighar@yahoo.com with the job title and page link so it can be reviewed.']
    ]
  }
}

export function LegalPage({ type, onClose }) {
  const page = pages[type] || pages.terms
  const Icon = page.icon
  const isModal = typeof onClose === 'function'
  return (
    <div className={isModal ? 'legal-overlay' : 'legal-page'} role={isModal ? 'dialog' : undefined} aria-modal={isModal ? 'true' : undefined} aria-label={page.title}>
      <section className={isModal ? 'legal-modal-sheet' : 'legal-page'}>
        <header className={isModal ? 'legal-modal-top' : 'legal-topbar'}>
          {isModal ? <><strong>{page.title}</strong><button type="button" className="legal-close" onClick={onClose} aria-label="Close legal information"><X size={21}/><span>Close</span></button></> : <><a className="brand" href="/"><span className="brand-mark">N</span><span>Naukri<span>Ghar</span><small>CAREER STARTS HERE</small></span></a><a className="legal-back" href="/"><ArrowLeft size={16}/> Back to website</a></>}
        </header>
        <main className="legal-main">
          <div className="legal-card">
            <div className="legal-icon"><Icon size={24}/></div>
            <span className="legal-eyebrow">{page.eyebrow}</span>
            <h1>{page.title}</h1>
            <p className="legal-intro">{page.intro}</p>
            {page.sections.map(([heading, body]) => <section className="legal-section" key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
            <div className="legal-contact">Questions? Email <a href="mailto:naukrighar@yahoo.com">naukrighar@yahoo.com</a>.</div>
            {!isModal && <nav className="legal-links" aria-label="Legal pages"><a href="/terms">Terms & Conditions</a><a href="/privacy-policy">Privacy Policy</a><a href="/disclaimer">Disclaimer</a></nav>}
          </div>
        </main>
        {!isModal && <footer className="legal-footer">© {new Date().getFullYear()} NaukriGhar. All rights reserved.</footer>}
      </section>
    </div>
  )
}

import React from 'react'
import { ArrowLeft, ShieldCheck, FileText, AlertTriangle, X } from 'lucide-react'

const pages = {
  terms: {
    icon: FileText,
    eyebrow: 'PLEASE READ BEFORE USING THE WEBSITE',
    title: 'Terms & Conditions',
    intro: 'These Terms & Conditions explain the rules for accessing and using NaukriGhar. By visiting or using this website, you agree to these terms. If you do not agree, please do not use the website.',
    sections: [
      ['1. About NaukriGhar', 'NaukriGhar is an independent job-information platform that helps visitors discover job notices and career opportunities in Pakistan. We are not a recruitment agency, employer, or government department unless a specific page clearly states otherwise.'],
      ['2. Acceptable use', 'You may use the website for lawful personal job-search and career purposes. You must not misuse the website, attempt to access restricted areas without permission, interfere with its operation or security, introduce harmful code, scrape or copy content in a way that harms the service, or submit unlawful, misleading, abusive, or infringing material.'],
      ['3. Job listings and verification', 'Job notices may be collected from publicly available sources or supplied by employers and other publishers. Details can change, be corrected, or become outdated. Before applying, check the original advertisement or the employer’s official website for the latest eligibility criteria, deadlines, location, salary, documents, and application method.'],
      ['4. Applications and hiring decisions', 'Unless a listing specifically says otherwise, applications are submitted to the employer or the external platform named in the listing. NaukriGhar does not decide who is shortlisted, interviewed, or hired, and cannot influence an employer’s recruitment process. You are responsible for the accuracy and completeness of the information you submit in an application.'],
      ['5. Fees and job-scam warning', 'Browsing job listings on NaukriGhar is free. NaukriGhar does not charge job seekers to secure a job or guarantee selection. Be cautious of anyone asking for money, passwords, one-time passwords (OTPs), bank PINs, or sensitive financial information in return for employment. Independently verify any payment request with the official employer before taking action.'],
      ['6. CV Builder', 'The CV Builder is a tool to help you prepare and download your CV. You are responsible for the accuracy of the details you enter and for reviewing the finished CV before sharing it. The tool does not apply for jobs or send your CV to employers on your behalf. Keep your downloaded CV secure.'],
      ['7. Third-party websites and services', 'The website may contain links to employer websites, application portals, or other third-party services. Those services are operated by others and may have their own terms, privacy policies, and security practices. You access them at your own discretion. NaukriGhar does not control their content or availability.'],
      ['8. Website content and intellectual property', 'NaukriGhar’s original branding, design, and original website material may not be copied, republished, or commercially used without permission. Job advertisements, employer names, logos, and other third-party materials remain the property of their respective owners and are included for informational purposes.'],
      ['9. Website availability and changes', 'We may correct, update, suspend, or remove listings, content, or website features when necessary. We aim to keep the website available but do not promise uninterrupted, error-free, or continuous access. We may update these terms by publishing a revised version on this page.'],
      ['10. Limitation of responsibility', 'To the extent permitted by applicable law, NaukriGhar is not responsible for losses arising from reliance on job information that has changed or has not been independently verified, an employer’s actions or recruitment decisions, or a third-party website or service. Nothing in these terms limits any right or responsibility that cannot legally be limited.'],
      ['11. Contact', 'For questions about these terms or to report a problem with website content, email naukrighar@yahoo.com.']
    ]
  },
  privacy: {
    icon: ShieldCheck,
    eyebrow: 'HOW WEBSITE INFORMATION IS HANDLED',
    title: 'Privacy Policy',
    intro: 'This page explains what information may be handled when you visit NaukriGhar or use its tools, why it is used, and the choices available to you.',
    sections: [
      ['1. Information you enter', 'The CV Builder asks for details such as your name, contact information, education, work history, skills, and an optional photo. These details are used in your browser to prepare the CV preview and download. The CV Builder does not send your CV details to an employer. Avoid entering information you do not want included in your CV.'],
      ['2. CV Builder usage count', 'When the CV Builder is used and the relevant service is available, the website may send a basic usage record to update the public CV-build counter. This counter record does not include the CV contents or the personal details entered into the CV.'],
      ['3. Website visit information', 'To understand general website usage, NaukriGhar may record a visit identifier, visit date, and page path. The website hosting provider and technical service providers may also process standard connection information, such as IP address and browser details, to deliver, maintain, and protect the website.'],
      ['4. Website operations and job information', 'NaukriGhar processes information needed to operate the website, manage job listings, maintain website functionality, and protect against unauthorized access. Job listings may contain information supplied by employers or other publishers, or collected from publicly available notices.'],
      ['5. Cookies and browser storage', 'The website or its service providers may use essential browser storage, cookies, or similar technologies for functionality, security, and session handling. You can manage cookies and site data through your browser settings, although blocking them may affect some website features.'],
      ['6. Sharing and external links', 'NaukriGhar does not sell the personal details you enter into the CV Builder and does not send those CV entries to employers. If you follow an application link, contact an employer, or use another website, that third party handles the information you provide under its own privacy policy. Information may also be disclosed where required by law or where reasonably necessary to protect the website and its users.'],
      ['7. Security and retention', 'We use the technical and organizational measures available to us to help protect website information. However, no website or online transmission can be guaranteed completely secure. Information may be kept for as long as reasonably needed for website operation, security, legal obligations, or the purpose for which it was collected.'],
      ['8. Your choices and requests', 'You can choose not to enter personal information into the CV Builder and can clear browser data through your browser settings. For a privacy question or a request about information handled by NaukriGhar, email naukrighar@yahoo.com and describe your request. We may need to verify your identity before responding.'],
      ['9. Policy updates', 'We may update this policy when website features or information-handling practices change. The latest version will be published on this page.']
    ]
  },
  disclaimer: {
    icon: AlertTriangle,
    eyebrow: 'IMPORTANT INFORMATION FOR JOB SEEKERS',
    title: 'Disclaimer',
    intro: 'NaukriGhar is provided as a job-information resource. Please verify important details with the original employer or official source before applying or making a decision.',
    sections: [
      ['1. Information is provided for general guidance', 'We make reasonable efforts to present useful job information, but we do not guarantee that every listing or detail is complete, accurate, authentic, current, or still open. Vacancies, deadlines, eligibility criteria, salaries, and application procedures may change without notice. The employer’s original advertisement and official website should be treated as the final source of recruitment information.'],
      ['2. No employment or selection guarantee', 'NaukriGhar does not provide jobs and does not promise employment, shortlisting, interviews, tests, or selection. All recruitment decisions, eligibility checks, interviews, and job offers are made by the relevant employer.'],
      ['3. Employers and job advertisements', 'A job notice appearing on NaukriGhar does not mean that NaukriGhar is affiliated with, represents, or has been officially approved by the employer. Employer names, logos, and advertisement material belong to their respective owners.'],
      ['4. Fraud and payment warning', 'Beware of fake recruiters and job scams. Never share your password, OTP, bank PIN, or sensitive financial details with an unknown person. Do not pay an unofficial agent or individual who promises guaranteed employment. Verify the vacancy and any fee request directly through the employer’s official contact details.'],
      ['5. External websites', 'Some listings may link to employer websites, application portals, or other third-party services. NaukriGhar does not control or guarantee the content, accuracy, security, privacy practices, or availability of those websites. Visiting or using an external website is your decision and responsibility.'],
      ['6. CV Builder', 'The CV Builder is provided as a convenience to help you prepare a CV. You are responsible for checking the information in your CV before downloading or sharing it, and for choosing where and with whom you share the file.'],
      ['7. Limitation of responsibility', 'To the extent permitted by applicable law, NaukriGhar is not liable for decisions made on the basis of job listings, changes made by employers, recruitment outcomes, fraudulent third parties, or loss arising from the use of external websites. Users should make their own checks before sharing information, paying money, or applying.'],
      ['8. Report an issue', 'If you find a suspicious, misleading, or incorrect listing, please email naukrighar@yahoo.com with the job title and page link so it can be reviewed.']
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

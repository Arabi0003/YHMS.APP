import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions | Yalerima Hifz Management System",
  description: "Terms and conditions draft for the Yalerima Hifz Management System.",
};

const sections: LegalSection[] = [
  {
    heading: "Acceptance and scope",
    paragraphs: [
      "These Terms and Conditions are intended to govern access to and use of Yalerima Hifz Management System (YHMS), a service associated with Yalerima Technologies Limited. The service is designed to support the organisation of Quran memorisation and related educational activities for authorised administrators, teachers, students, and parents or guardians. By accessing or using the service, a user should be given a reasonable opportunity to read these terms and any applicable policies before being asked to accept them.",
      "This is a draft and must be reviewed against the final product, contracts, and applicable law before publication. Yalerima must confirm the legal entity that operates the service, the address and contact details to be used for formal notices, any fees, the applicable governing law, and the dispute-resolution process. If an institution enters into a separate agreement with Yalerima, that agreement may contain additional service-specific terms. The final documents should explain how conflicts between documents are resolved.",
    ],
  },
  {
    heading: "Definitions and roles",
    paragraphs: [
      "In these terms, “YHMS” means the Yalerima Hifz Management System and its enabled features; “Yalerima” means the verified legal entity responsible for providing the service; “user” means a person authorised to access it; and “institution” means a school, learning centre, or organisation using the service to manage educational activity. “Account information” means information used to create and administer a user account. “Learning records” means memorisation progress, revision, attendance, assessment, teacher feedback, or similar records where those features are enabled.",
      "The service may provide different permissions to administrators, super administrators, teachers, students, and parents or guardians. The availability of a role does not give every user access to every record. The institution and Yalerima should define their respective responsibilities for account creation, permissions, content accuracy, support, and legal compliance. Users should use only the account and permissions assigned to them and must not attempt to obtain access beyond their authorisation.",
    ],
  },
  {
    heading: "Eligibility and student accounts",
    paragraphs: [
      "Users must provide information that is accurate to the extent reasonably required for account creation and must keep it updated when necessary. An institution or administrator should create accounts only for people it is authorised to enrol. Where a student is a child, the institution and Yalerima must follow the applicable requirements for guardian involvement, consent, and age-appropriate information. These terms do not remove any legal rights that a child, parent, or guardian may have.",
      "Account credentials must be kept confidential. Users must not share passwords, impersonate another person, or permit an unauthorised person to use their account. If a user believes that an account has been compromised, the user should notify the institution or the verified Yalerima support channel promptly and follow reasonable recovery instructions. Yalerima should provide a secure process for password resets and account recovery before production use.",
    ],
  },
  {
    heading: "Permitted use and prohibited conduct",
    paragraphs: [
      "Users may use YHMS only for lawful, authorised educational and administrative purposes consistent with the service's intended role. Users should provide truthful information, treat other members respectfully, protect the confidentiality of student records, and follow the reasonable policies of their institution. The service must not be used to harass, threaten, exploit, or unlawfully discriminate against another person, or to distribute unlawful, deceptive, or malicious material.",
      "Users must not attempt to bypass authentication or role permissions, probe or disrupt systems without authorisation, introduce malware, interfere with another person's account, scrape private records, or copy information for an unrelated purpose. Users must not upload material they do not have the right to use or disclose another person's private information without authority. Nothing in these terms prohibits activity that cannot lawfully be restricted, including legally protected reporting or exercising applicable statutory rights.",
    ],
  },
  {
    heading: "Educational records and responsibility for content",
    paragraphs: [
      "YHMS may help authorised users record memorisation progress, revision activity, attendance, assessments, and feedback. Such records are tools for organising learning and communication; they do not independently guarantee a particular educational outcome, level of memorisation, examination result, or religious qualification. Teachers and institutions remain responsible for their professional or educational judgements and for checking that records are accurate, fair, and appropriate for the student's circumstances.",
      "Users should correct mistakes through the authorised process rather than falsify, conceal, or manipulate records. A system administrator should not change a student's record without a legitimate purpose and appropriate authority. If the service supports notes or comments, users should keep them relevant, respectful, and suitable for the educational setting. Yalerima should document audit controls and dispute procedures for material changes to records where those controls are provided by the production system.",
    ],
  },
  {
    heading: "Privacy and data handling",
    paragraphs: [
      "Use of YHMS is also subject to the Privacy Policy, which describes the intended handling of personal information. The final Privacy Policy must accurately explain what information is collected, why it is needed, who may access it, whether service providers receive it, and how long it is retained. Where the Privacy Policy and these terms address the same subject differently, the final published documents should be reviewed and revised to avoid contradiction rather than leaving users to guess which rule applies.",
      "Users should not enter unnecessary sensitive information into profiles, notes, or support messages. Institutions must ensure that the people they enrol and the information they upload are handled under an appropriate lawful basis and within their authority. Yalerima must not claim to be certified, fully compliant with a particular standard, or guaranteed secure unless that claim has been independently verified and remains accurate.",
    ],
  },
  {
    heading: "Intellectual property and permitted materials",
    paragraphs: [
      "The YHMS name, visual identity, software, interface, original documentation, and other materials may be protected by intellectual-property laws and may belong to Yalerima or its respective licensors. Except for rights expressly granted in a written agreement or required by law, access to the service does not transfer ownership of those materials to a user. Users may not copy, sell, reverse engineer, redistribute, or commercially exploit protected elements except where they have permission or the law permits the activity.",
      "Users and institutions retain any rights they already hold in content they submit, subject to the permissions needed to operate the service. By submitting content, a user should grant only the limited permission necessary for YHMS to store, display, and process it for the authorised educational purpose. The final terms should specify whether any additional licence is needed and should not claim ownership of a student's personal work merely because it is stored in the system. Users must respect copyright and other rights in materials they upload.",
    ],
  },
  {
    heading: "Availability, maintenance, and changes",
    paragraphs: [
      "Yalerima will aim to provide a useful and reliable service, but uninterrupted access cannot be guaranteed. Access may be affected by internet connectivity, third-party infrastructure, maintenance, software updates, security incidents, or events outside reasonable control. Where practicable, planned maintenance and material service changes should be communicated to affected institutions. Yalerima should describe any actual support commitments, uptime targets, or service levels in a separate written agreement rather than implying that a specific guarantee exists in these general terms.",
      "Features may be added, modified, or discontinued as the product develops. Material changes should be assessed for their effect on users, learning records, privacy, and accessibility. If a change requires renewed consent or a contractual update, the appropriate process should be followed. Users should not rely on an experimental or clearly labelled preview feature as their only record of an important educational or administrative decision.",
    ],
  },
  {
    heading: "Suspension, termination, and account closure",
    paragraphs: [
      "Access may need to be restricted if an account is compromised, a user breaches these terms, an institution's authorisation ends, a legal requirement applies, or continued access presents a credible security or safety risk. Any suspension should be proportionate to the situation, with notice and an opportunity to resolve the issue where reasonably practicable and legally appropriate. Emergency restrictions may be necessary to protect users, student records, or the system while an incident is investigated.",
      "The final service arrangements should explain who can close an account, what happens when a student or staff member leaves an institution, and how authorised records can be exported or transferred where permitted. Account closure does not automatically mean that every record can be erased immediately; retention obligations and backup processes may apply. Users should be told how to request closure, what information will remain, and when it is expected to be deleted or anonymised.",
    ],
  },
  {
    heading: "Disclaimers and limitations",
    paragraphs: [
      "To the extent permitted by applicable law, YHMS is provided subject to the limitations and conditions stated in the final service agreement. Yalerima does not promise that the service will always be error-free, available on every device, or suitable for every institution's particular requirements unless such a commitment is expressly agreed in writing. Users should maintain appropriate institutional records and should not treat the service as a substitute for all independent record-keeping or professional judgement.",
      "Nothing in these terms excludes or limits a right, remedy, duty, or liability that cannot lawfully be excluded or limited. Any liability provisions must be reviewed by qualified counsel for the applicable jurisdiction and the actual business model. This draft deliberately does not invent a liability cap, warranty exclusion, refund rule, or statutory waiver because those matters depend on the final product, contracts, and law.",
    ],
  },
  {
    heading: "Third-party services and external links",
    paragraphs: [
      "YHMS may provide links to external websites or depend on third-party services for specific functions. An external website is not necessarily operated or controlled by Yalerima, and its content, availability, and privacy practices may differ from those of YHMS. Users should review the terms and privacy information of an external service before providing information to it. A link is provided for convenience and should not automatically be treated as an endorsement or guarantee.",
      "Before launch, Yalerima should identify material third-party dependencies and ensure that the relevant agreements and disclosures are in place. Integrations should receive appropriate security and privacy review, particularly if student information or account identifiers may be sent to an external provider. Users should not assume that an external feature is available or that it has been approved for student data unless Yalerima and the institution have confirmed the arrangement.",
    ],
  },
  {
    heading: "Complaints, governing law, and updates",
    paragraphs: [
      "Users who have a concern about the service should first use the verified support channel published by Yalerima or contact their institution's designated administrator. Complaints involving personal information should also be handled under the Privacy Policy. Yalerima should maintain a practical process for acknowledging, investigating, and responding to complaints and should direct users to any applicable regulatory or statutory route where required. Contact details and response commitments must be confirmed before these terms are published.",
      "The governing law, court jurisdiction, and any alternative dispute-resolution process must be expressly confirmed by Yalerima and reviewed for enforceability before publication. This draft does not select a governing law on the company's behalf. Yalerima may revise these terms as the service changes, subject to applicable law and any contractual requirements. Material revisions should be dated and communicated appropriately. If any provision is found unenforceable, the remaining provisions should continue only to the extent permitted by applicable law.",
    ],
  },
];

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <LegalPage
      locale={locale}
      title="Terms & Conditions"
      subtitle="The proposed rules for fair, secure, and responsible use of YHMS."
      effectiveDate="Draft — publication date to be confirmed"
      sections={sections}
    />
  );
}
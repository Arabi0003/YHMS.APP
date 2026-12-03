import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy | Yalerima Hifz Management System",
  description: "Privacy policy draft for the Yalerima Hifz Management System.",
};

const sections: LegalSection[] = [
  {
    heading: "Introduction and scope",
    paragraphs: [
      "This Privacy Policy explains how Yalerima Hifz Management System (YHMS), a service associated with Yalerima Technologies Limited, intends to handle information in connection with its website, learning-management features, communications, and related services. It is written to help students, parents or guardians, teachers, administrators, and other visitors understand the privacy principles that should guide the service. It applies to information provided directly by a person, information created through use of the system, and information supplied by an authorised school or organisation, subject to the final operating arrangements.",
      "This document is a publication draft, not a claim that every described process is already implemented. Before launch, Yalerima must verify the responsible legal entity, contact details, data flows, hosting locations, retention periods, and applicable legal obligations. If actual practices differ from this draft, the policy must be updated to describe the real practices accurately. Where a separate school, institution, or customer determines why information is collected, the respective responsibilities must also be documented clearly.",
    ],
  },
  {
    heading: "Information that may be collected",
    paragraphs: [
      "Depending on the features enabled and the institution's arrangements, YHMS may need basic account details such as a person's name, username, email address, telephone number, assigned role, and account status. A student profile may contain class or group information and learning records needed to organise Quran memorisation, revision, attendance, assessments, and teacher feedback. Parent or guardian details may be used to connect an authorised guardian with a student's learning record. Teacher and administrator profiles may contain role, assignment, and permission information needed to operate the system.",
      "When a person contacts support, the information they choose to provide may include a message, contact details, screenshots, or information needed to investigate a reported problem. Technical services may also process operational information such as browser type, device information, timestamps, security events, and error logs. The exact technical data collected depends on the hosting provider, application configuration, and security tools actually used. Yalerima should not collect sensitive information simply because it might be useful someday; collection should be limited to a defined and legitimate service need.",
    ],
  },
  {
    heading: "Children, students, and guardian involvement",
    paragraphs: [
      "YHMS is intended to support learning environments that may include children. Information about a student must therefore receive careful handling. Before enabling student accounts, Yalerima and the participating institution should establish who is authorised to enrol students, what guardian involvement is required, how consent or another lawful basis is documented, and how requests concerning a child's information will be handled. The required approach may differ according to the student's age, the institution's role, and applicable law.",
      "A school or authorised administrator should only create or update student profiles when properly authorised to do so. Parents and guardians should receive access only to records they are entitled to see, and students should not be exposed to another student's profile or assessment. Public demonstrations, test accounts, screenshots, and training materials should use fictional or suitably de-identified information. Yalerima must confirm the safeguards that are actually in place before representing them as operational guarantees.",
    ],
  },
  {
    heading: "Purposes and lawful grounds for processing",
    paragraphs: [
      "Personal information may be used to create and maintain accounts, authenticate users, assign permissions, connect students with authorised teachers and guardians, organise memorisation and revision records, record attendance or assessments where enabled, provide requested support, protect the system, and communicate important service information. Information may also be used to diagnose faults, maintain backups, investigate suspected misuse, and meet legal obligations. Optional uses, such as promotional communications or additional analytics, should be separately assessed and should not be assumed to be necessary for the core educational service.",
      "The lawful basis for each processing activity must be identified under the law applicable to the actual circumstances. Depending on the context, this may involve consent, steps connected with a service request, a legal obligation, or another recognised lawful basis. Yalerima should document the basis for each purpose, explain it in accessible language, and provide a meaningful route for questions. Where consent is relied upon, the process should record it appropriately and explain how it can be withdrawn without affecting processing that was lawful before withdrawal.",
    ],
  },
  {
    heading: "Access controls and authorised sharing",
    paragraphs: [
      "Information should be visible only to people who need it for an authorised purpose. The system's intended roles include administrators, super administrators, teachers, students, and parents or guardians. Each role should receive only the permissions required for its duties. For example, a student should not be able to browse another student's private learning records, and a guardian's access should be limited to the student or students properly associated with that guardian. Yalerima must test these rules on the server as well as in the user interface.",
      "Information may need to be shared with an institution that administers the student's learning, with service providers supporting hosting or communications, or with a competent authority where disclosure is legally required. Such sharing should be limited to the information necessary for the relevant purpose and governed by appropriate instructions, agreements, and safeguards. Personal information should not be sold. Any future use of a third-party integration, external analytics service, or artificial-intelligence feature must be assessed and disclosed before personal data is sent to it.",
    ],
  },
  {
    heading: "Security and incident handling",
    paragraphs: [
      "Yalerima should implement security measures appropriate to the nature of the information and the risks involved. Depending on the final architecture, these measures may include encrypted connections, secure password handling, role-based access, administrative audit records, software updates, restricted access to production systems, protected backups, and procedures for removing access when a person leaves an organisation. No online system can responsibly promise absolute security, and this policy must not be interpreted as a guarantee that unauthorised access or service interruption is impossible.",
      "A suspected privacy or security incident should be assessed promptly, documented, contained where practicable, and escalated to the people responsible for security and legal compliance. Where notification is required by applicable law, affected people and relevant authorities should be informed within the required period and with appropriate details. Yalerima should establish an incident-response procedure before launch, including responsibilities, decision-making authority, and a process for preserving evidence without unnecessary exposure of personal information.",
    ],
  },
  {
    heading: "Retention, correction, and deletion",
    paragraphs: [
      "Personal information should be retained only for as long as it is reasonably needed for the stated purpose, a documented educational or administrative requirement, security, dispute resolution, or a legal obligation. Different categories may need different retention periods: account records, student progress histories, support messages, security logs, and backups should not automatically be kept for the same length of time. The final policy should specify actual retention periods or clear criteria for deciding them, based on confirmed institutional and legal requirements.",
      "When information is no longer needed, it should be securely deleted, anonymised, or otherwise handled according to a documented retention process. Backup copies may remain for a limited period while ordinary backup rotation completes, provided this is explained and managed safely. An authorised user or guardian may request correction of inaccurate information or ask whether deletion is available. Some records may need to be retained for legitimate reasons; where a request cannot be fully granted, the reason and any available options should be explained.",
    ],
  },
  {
    heading: "Individual rights and privacy requests",
    paragraphs: [
      "Subject to applicable law and the circumstances of processing, a person may be entitled to request access to their personal information, correction of inaccuracies, deletion, restriction of certain processing, objection to particular uses, or a portable copy of information. A person may also have the right to withdraw consent where consent is the relevant basis. These rights are not absolute in every situation, and some requests may require identity verification or coordination with the school or organisation responsible for the record.",
      "Yalerima should provide a clear privacy-request channel and maintain a process for recording, verifying, assessing, and responding to requests within applicable deadlines. Requests concerning a student may need to be submitted by an authorised parent, guardian, or institution, depending on the law and the student's circumstances. Identity documents should not be requested unless necessary and proportionate. If a request is refused or limited, the response should explain the reason and any available complaint or appeal route.",
    ],
  },
  {
    heading: "Cookies, analytics, and external services",
    paragraphs: [
      "The website may require essential technical storage or cookies to maintain a session, protect an account, remember a necessary preference, or provide a requested function. Whether optional analytics, advertising, or preference cookies are used must be confirmed from the production configuration. If non-essential technologies are introduced, Yalerima should provide appropriate information and obtain consent where required. Visitors should not be told that a cookie banner or tracking technology exists unless it is actually implemented.",
      "Some features may depend on external services, such as hosting, email delivery, security monitoring, or prayer-time information. When an external service receives a request, it may receive technical information such as an IP address or request metadata. The final policy should identify material providers or categories of providers, describe the relevant transfers, and link to their current privacy information where appropriate. External services can change their practices, so integrations should be reviewed periodically and removed when they are no longer necessary.",
    ],
  },
  {
    heading: "International transfers and legal compliance",
    paragraphs: [
      "Information may be processed in Nigeria or in another country depending on the actual hosting and service-provider arrangements. Before launch, Yalerima should identify where production data and backups are stored and determine whether any cross-border transfer rules apply. Appropriate contractual, technical, and organisational safeguards should be put in place where required. This policy should be updated if hosting locations or material service providers change.",
      "Yalerima should assess its obligations under applicable Nigerian data-protection law and any other law that applies to the people, institutions, or processing activities involved. Nothing in this draft is a legal opinion or a substitute for a qualified privacy review. The company should also define how it will handle complaints, regulator enquiries, and legally binding requests for disclosure, ensuring that any disclosure is reviewed and limited to what is lawfully required.",
    ],
  },
  {
    heading: "Changes, contact, and policy review",
    paragraphs: [
      "This policy may need to change when YHMS adds features, changes providers, adopts new security measures, or becomes subject to new legal requirements. Material changes should be communicated in an appropriate way, and the effective date should be updated. A revised policy should not silently rewrite the explanation of earlier processing. Where a new purpose requires consent or another additional step, the necessary step should be completed before that processing begins.",
      "For privacy questions, access requests, corrections, or complaints, users should contact Yalerima Technologies Limited through the official contact channel published on the verified Yalerima website at https://www.yalerima.com.ng. Before publication, Yalerima must add and test a dedicated privacy email address or other monitored contact method, confirm its registered legal details, and state any applicable response process. Do not publish invented contact details or imply that a request channel is monitored until it has been established.",
    ],
  },
];

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <LegalPage
      locale={locale}
      title="Privacy Policy"
      subtitle="How personal information should be handled across the Yalerima Hifz Management System."
      effectiveDate="Draft — publication date to be confirmed"
      sections={sections}
    />
  );
}
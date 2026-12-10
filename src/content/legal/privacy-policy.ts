import type { LegalDocument } from './types';

/**
 * Round 9, Part 4 — Privacy Policy text. Written for this site in our own
 * words, in plain language, with the Digital Personal Data Protection Act,
 * 2023 and the Information Technology Act, 2000 in mind. `{{tokens}}`: see
 * `./types.ts`.
 */
export const PRIVACY_POLICY: LegalDocument = {
  title: 'Privacy Policy',
  path: '/privacy-policy',
  intro:
    'This policy explains, in plain words, what personal information {{companyName}} collects when you visit {{website}}, send us an enquiry or travel with us, why we need it, who we share it with and what you can ask us to do with it.',
  sections: [
    {
      id: 'who-we-are',
      title: 'Who we are and what this policy covers',
      blocks: [
        {
          kind: 'p',
          text: '{{companyName}} is a travel company based in Ahmedabad, Gujarat, India. We plan and run tour packages, group tours and custom trips. The business is run by {{legalEntityName}} ({{legalEntityType}}), GSTIN {{gstin}}.',
        },
        {
          kind: 'p',
          text: 'For the personal data described here, we are the “data fiduciary”: we decide why and how it is used. This policy covers our website {{website}}, enquiries you send us by form, phone, WhatsApp or email, and the bookings and trips that follow.',
        },
        {
          kind: 'p',
          text: 'It does not cover other companies’ websites or apps, even when we link to them (see “Third-party links” below).',
        },
      ],
    },
    {
      id: 'what-we-collect',
      title: 'What information we collect',
      blocks: [
        { kind: 'p', text: 'We only ask for what we need for the step you are at.' },
        {
          kind: 'ul',
          items: [
            'When you enquire: your name, mobile number, email, city, preferred travel dates, number of travellers and any message you write. If you build a custom trip, the places, travel style and month you choose.',
            'When you book: the name, age and gender of every traveller, and the ID or passport details that trains, airlines, hotels or visa offices ask for. Where a trip needs it, emergency contact details and any health information you choose to tell us (for example for a high-altitude trip).',
            'When you pay: payment records such as the amount, date, mode and transaction reference. We do not see or store your full card or bank login details; those stay with the bank or payment provider.',
            'When you use the website: basic technical data that any web server receives, such as your IP address, browser type, the pages you open and when. We do not run advertising trackers on this site.',
            'When you write a review: your name, the trip, your rating, your words and any photo you upload. Approved reviews are shown publicly on the website.',
          ],
        },
      ],
    },
    {
      id: 'how-we-use-it',
      title: 'How we use it',
      blocks: [
        {
          kind: 'ul',
          items: [
            'To answer your enquiry and send you quotes and itineraries.',
            'To plan and book your trip: train and flight tickets, hotel rooms, vehicles, permits and guides.',
            'To check you in at hotels and through ticket and ID checks on the way.',
            'To issue invoices and keep accounts and GST records.',
            'To keep you updated before and during the trip on WhatsApp, by phone or by email (departure times, changes, reminders).',
            'To improve our trips and this website, using feedback and reviews.',
            'To meet legal duties, for example tax law, or a lawful request from a government authority.',
          ],
        },
        {
          kind: 'p',
          text: 'We will not use your details for a purpose that has nothing to do with the above without asking you first.',
        },
      ],
    },
    {
      id: 'legal-basis',
      title: 'Legal basis and consent',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Consent: when you send an enquiry or a review, you agree to us using those details to reply to you and, for reviews, to show the review on the website.',
            'Your booking: once you book, we use travellers’ details because the trip cannot be arranged without them.',
            'Legal obligation: some records, such as invoices and tax records, we must keep by law.',
          ],
        },
        {
          kind: 'p',
          text: 'You can withdraw your consent at any time by writing to {{email}} or messaging us on WhatsApp. We will then stop using your details for that purpose. Withdrawing consent does not undo what was done before, and we may still need to keep records the law requires. If a trip is already booked, withdrawing consent for details the trip depends on may mean we cannot run that booking.',
        },
      ],
    },
    {
      id: 'sharing',
      title: 'Who we share it with',
      blocks: [
        { kind: 'p', text: 'We share only what each partner needs to deliver your trip, and only for that trip:' },
        {
          kind: 'ul',
          items: [
            'hotels and homestays (names, ID details for check-in);',
            'transport operators and drivers (names, pick-up details, phone numbers);',
            'Indian Railways, airlines and their ticketing agents (passenger names, ages, gender, ID details);',
            'local guides and activity providers (names, group size);',
            'banks and payment providers (to receive and refund payments);',
            'government authorities, courts or police, when the law requires it.',
          ],
        },
        { kind: 'note', text: 'We never sell your personal data, and we do not share it with anyone for their own marketing.' },
      ],
    },
    {
      id: 'cookies',
      title: 'Cookies and analytics',
      blocks: [
        {
          kind: 'p',
          text: 'This website does not use advertising or analytics cookies. What it does use:',
        },
        {
          kind: 'ul',
          items: [
            'Session storage in your browser, to remember for this visit that you have already seen our enquiry pop-up, so it does not keep coming back. It is cleared when you close the browser.',
            'Cloudflare Turnstile on our forms, a spam check that may read basic browser and device signals to tell people from bots.',
            'Embedded media from other providers (for example a video on the home page), which may set that provider’s own cookies when it loads.',
          ],
        },
        {
          kind: 'p',
          text: 'You can block or delete cookies and site data in your browser settings. The website will still work; forms may ask you to complete the spam check again.',
        },
      ],
    },
    {
      id: 'retention',
      title: 'How long we keep data',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Enquiries that did not turn into a booking: {{enquiryRetention}}, then deleted.',
            'Booking, invoice, payment and GST records: for as long as Indian tax and accounting law requires.',
            'ID and passport copies: only as long as the trip and the related ticket or hotel rules need them.',
            'Reviews: while they are shown on the website, or until you ask us to remove yours.',
          ],
        },
      ],
    },
    {
      id: 'security',
      title: 'How we protect it',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Access control: our booking system and records are behind a login.',
            'Limited staff access: only the team members handling your enquiry or trip see your details.',
            'Encrypted backups, and an encrypted (HTTPS) connection between your browser and this website.',
          ],
        },
        {
          kind: 'p',
          text: 'No system is perfectly secure. If a breach ever affects your personal data, we will tell you and the authorities as the law requires.',
        },
      ],
    },
    {
      id: 'your-rights',
      title: 'Your rights',
      blocks: [
        { kind: 'p', text: 'You can ask us to:' },
        {
          kind: 'ul',
          items: [
            'tell you what personal data we hold about you and how we use it;',
            'correct, complete or update it;',
            'delete it, where we no longer need it and the law does not require us to keep it;',
            'stop using it, by withdrawing your consent;',
            'look into a complaint about how we handled it.',
          ],
        },
        {
          kind: 'p',
          text: 'To use any of these rights, write to {{email}} or call {{phone}}. We may ask you to confirm who you are before we act, so we never hand your data to someone else. If you are not happy with our answer, you can contact our Grievance Officer (below) and, after that, the Data Protection Board of India.',
        },
      ],
    },
    {
      id: 'children',
      title: 'Children’s data',
      blocks: [
        {
          kind: 'p',
          text: 'Children travel with us on family and group trips, but their bookings are made by a parent or guardian. We collect a child’s details (such as name, age and ID where tickets need it) only from that parent or guardian and only for the trip. Our website and forms are not meant for children to use on their own.',
        },
      ],
    },
    {
      id: 'third-party-links',
      title: 'Third-party links',
      blocks: [
        {
          kind: 'p',
          text: 'Our website links to Instagram, Facebook, WhatsApp and Google Maps. When you open those, the other company’s own privacy policy applies, not this one. Messages you send us on WhatsApp also pass through WhatsApp’s service.',
        },
      ],
    },
    {
      id: 'changes',
      title: 'Changes to this policy',
      blocks: [
        {
          kind: 'p',
          text: 'We may update this policy when our services or the law change. The date at the top shows the latest version. If a change matters for how we use details you already gave us, we will tell you directly.',
        },
      ],
    },
    {
      id: 'grievance-officer',
      title: 'Grievance Officer and contact',
      blocks: [
        {
          kind: 'p',
          text: 'Grievance Officer: {{grievanceOfficerName}}, {{companyName}}, {{address}}. Email {{email}}, phone {{phone}}.',
        },
        {
          kind: 'p',
          text: 'We will acknowledge your message and reply {{grievanceResponseTime}}. Please include your name, the phone number or email you used with us, and the trip or enquiry it is about.',
        },
      ],
    },
  ],
};

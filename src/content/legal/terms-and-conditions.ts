import { CANCELLATION_DOMESTIC, CANCELLATION_INTERNATIONAL, TO_BE_CONFIRMED } from './legal-placeholders';
import type { LegalDocument } from './types';

const tbcRows = (rows: ReadonlyArray<readonly [string, string]>) => (rows.length > 0 ? rows : [[TO_BE_CONFIRMED, TO_BE_CONFIRMED] as const]);

/**
 * Round 9, Part 4 — Terms & Conditions text, written for this site in our
 * own words. `{{tokens}}`: see `./types.ts`. Values the owner has not
 * confirmed yet live in `./legal-placeholders.ts`.
 */
export const TERMS_AND_CONDITIONS: LegalDocument = {
  title: 'Terms & Conditions',
  path: '/terms-and-conditions',
  intro:
    'These terms explain how booking a trip with {{companyName}} works: what you can expect from us, what we expect from you, and what happens if plans change. Please read them before you book.',
  sections: [
    {
      id: 'about',
      title: 'About these terms and agreement',
      blocks: [
        {
          kind: 'p',
          text: 'These terms are between you and {{companyName}}, run by {{legalEntityName}} ({{legalEntityType}}), GSTIN {{gstin}}, of {{address}} (“we”, “us”).',
        },
        {
          kind: 'p',
          text: 'They apply when you use {{website}} and when you book a tour package, group tour or custom trip with us. The person who makes the booking accepts these terms for everyone travelling on it and should share them with the group.',
        },
        {
          kind: 'p',
          text: 'Your written quote or booking confirmation may add details for your trip. If it says something different from these terms, the quote or confirmation applies for that trip.',
        },
      ],
    },
    {
      id: 'website',
      title: 'Using this website',
      blocks: [
        {
          kind: 'ul',
          items: [
            'We keep itineraries, photos and prices on this website as accurate as we can, but hotels, routes and fares change. Photos show the destination or the kind of stay, not always the exact room or vehicle.',
            'Prices on the website are a guide and can change until your booking is confirmed.',
            'Sending an enquiry, a form or a WhatsApp message is not a booking. Nothing is reserved until we confirm it to you in writing and receive your payment.',
          ],
        },
      ],
    },
    {
      id: 'bookings',
      title: 'Bookings and confirmation',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Tell us the full names, ages and ID details of every traveller exactly as on their ID. Tickets issued on wrong details may not be accepted, and changing them can cost extra.',
            'A booking is confirmed when we send you a written confirmation (on WhatsApp or email) after receiving your deposit.',
            'Train and flight seats are subject to availability at the time of booking. Waitlisted train tickets are not confirmed seats.',
            'Age rules: {{ageLimits}}.',
          ],
        },
      ],
    },
    {
      id: 'payments',
      title: 'Payments',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Deposit to confirm a booking: {{bookingDeposit}}.',
            'Balance due: {{balanceDueBy}}. If the balance is not paid on time, we may treat the booking as cancelled by you (see section 6).',
            'Ways to pay: {{paymentModes}}.',
            'Always pay to our official accounts or at our office, and keep your receipt. We will never ask you to pay into a personal account.',
          ],
        },
      ],
    },
    {
      id: 'prices',
      title: 'Prices, GST and inclusions / exclusions',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Prices are per person, as shown on our website and quotes, unless the quote says otherwise. Fares can depend on the room sharing, the train class and the age of the traveller.',
            'GST is charged as shown on your quote.',
            'Each package lists what it includes (for example stays, meals, transport, sightseeing) and what it does not. Anything not listed as included is not part of the price: typically personal expenses, entry tickets, activities, porters, tips and travel insurance, unless your quote includes them.',
            'Prices depend on the season and dates. A price shown for one departure does not apply to another.',
            'If a government tax, fuel surcharge or rail or air fare changes after you book, we may need to pass that change on. We will show you the reason.',
          ],
        },
      ],
    },
    {
      id: 'cancellation-by-traveller',
      title: 'Cancellation by the traveller',
      blocks: [
        {
          kind: 'p',
          text: 'To cancel, tell us in writing (WhatsApp or email). The charge depends on how many days before departure we receive your message:',
        },
        {
          kind: 'table',
          caption: 'Domestic trips',
          head: ['Days before departure', 'Cancellation charge'],
          rows: tbcRows(CANCELLATION_DOMESTIC),
        },
        {
          kind: 'table',
          caption: 'International trips',
          head: ['Days before departure', 'Cancellation charge'],
          rows: tbcRows(CANCELLATION_INTERNATIONAL),
        },
        {
          kind: 'p',
          text: 'Train, flight, visa and permit charges follow the rules of the railway, airline or office that issued them, and some are not refundable at all. Not turning up, or leaving a trip part-way, is treated as a cancellation with no refund for the unused part.',
        },
      ],
    },
    {
      id: 'refunds',
      title: 'Refunds',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Refunds are paid back to the person who paid, to the same account or by the same mode where possible.',
            'Timeline: {{refundTimeline}}.',
            'Refunds for train and flight tickets depend on when the railway or airline refunds us.',
          ],
        },
      ],
    },
    {
      id: 'changes',
      title: 'Changes and rescheduling',
      blocks: [
        { kind: 'p', text: 'By you: {{reschedulingRules}}. Any extra cost from the change (new tickets, hotel differences) is paid by you.' },
        {
          kind: 'p',
          text: 'By us: in the mountains and on long road journeys, plans sometimes have to change because of weather, landslides, road closures, strikes, natural events or government orders. In those cases we may change the route, the order of the days, the hotel (to one of a similar standard) or timings, to keep the group safe. We will always explain why. Extra costs caused by such events (for example an extra night when a road is closed) are not part of the package price; we will agree them with you and keep them as low as we can.',
        },
      ],
    },
    {
      id: 'cancellation-by-us',
      title: 'Cancellation by Guruji Travel Yatra',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Group departures need at least {{minimumGroupSize}} to run. If a departure does not reach this, we will tell you as early as we can and offer another date or a full refund of what you paid us.',
            'If we have to cancel because of events outside our control (force majeure, such as natural disasters, epidemics, war, civil unrest or government orders), we will offer another date or refund what we can recover from hotels, transport and other suppliers.',
            'We are not responsible for the cost of things you booked separately, such as your own flights to the starting point, unless we arranged them.',
          ],
        },
      ],
    },
    {
      id: 'documents',
      title: 'Travel documents and ID',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Every traveller must carry a valid government photo ID (for example Aadhaar, passport, voter ID or driving licence). Hotels and ticket checks may refuse travellers without one.',
            'For international trips, a passport valid for the period the destination requires, and any visa, are the traveller’s responsibility. We can help with the paperwork, but the decision is the embassy’s.',
            'If a traveller cannot travel because of missing or invalid documents, it counts as a cancellation by the traveller.',
          ],
        },
      ],
    },
    {
      id: 'health',
      title: 'Health, fitness and safety',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Some of our trips go to high altitude, involve long road journeys or walking on steep paths. Make sure you are fit for the trip you choose, and ask a doctor if you are unsure.',
            'Please tell us before booking about any medical condition, pregnancy or mobility need that could affect the trip, so we can plan for it.',
            'Carry your own medicines and prescriptions.',
            'Follow the instructions of our trip leader, guides and drivers, especially on safety. They may stop a traveller from an activity if it is not safe.',
          ],
        },
      ],
    },
    {
      id: 'conduct',
      title: 'Conduct on group trips',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Be on time. The group cannot wait long for one person, and a missed departure is the traveller’s cost.',
            'Treat fellow travellers, staff, local people and places of worship with respect.',
            'Follow the trip’s rules on alcohol and smoking, which the trip leader explains at the start, and the rules of every temple, hotel and region you visit. Illegal drugs are never allowed.',
            'We may remove a traveller from the trip, without refund, if their behaviour puts others at risk or seriously disturbs the group. Any cost of their return is theirs.',
          ],
        },
      ],
    },
    {
      id: 'belongings',
      title: 'Personal belongings',
      blocks: [
        {
          kind: 'p',
          text: 'Your luggage, money, phones and valuables are your responsibility throughout the trip, including on vehicles and in hotels. We will help you if something is lost, but we are not liable for the loss. Travel insurance is a good idea.',
        },
      ],
    },
    {
      id: 'third-party-services',
      title: 'Third-party services',
      blocks: [
        {
          kind: 'p',
          text: 'Hotels, trains, flights, vehicles, guides and activities are provided by independent businesses under their own rules. We choose them carefully and speak up for you if something goes wrong, but we cannot control how they run their services, and their own terms apply too.',
        },
      ],
    },
    {
      id: 'liability',
      title: 'Limitation of liability',
      blocks: [
        {
          kind: 'p',
          text: 'We are responsible for arranging your trip with reasonable care. We are not liable for loss, injury, delay or extra cost caused by third-party providers, by events outside our control, or by a traveller not following these terms or our team’s instructions. Where we are liable, our liability is limited to the amount you paid us for the trip, except where the law does not allow such a limit.',
        },
      ],
    },
    {
      id: 'photos',
      title: 'Photos and videos',
      blocks: [
        {
          kind: 'p',
          text: 'Our team sometimes takes photos and videos on trips and may use them on our website and social media. If you would rather not appear, tell the trip leader or write to us, and we will not use or will remove images where you can be recognised.',
        },
      ],
    },
    {
      id: 'reviews',
      title: 'Reviews and website content',
      blocks: [
        {
          kind: 'ul',
          items: [
            'Reviews you send us should be honest and about your own trip. We may decline or remove reviews that are abusive, false or not about a trip with us,.',
            'By sending a review or photo, you allow us to show it on our website and social media, with your name and trip.',
            'The text, design and photos on this website belong to us or to those who licensed them to us. Please do not copy them for commercial use without our permission.',
          ],
        },
      ],
    },
    {
      id: 'complaints',
      title: 'Complaints and disputes',
      blocks: [
        {
          kind: 'p',
          text: 'If something is not right during the trip, tell the trip leader straight away so we can fix it there and then. If it is still not resolved, write to us at {{email}} as soon as you can after returning, with the details. We will look into it and reply.',
        },
        {
          kind: 'p',
          text: 'These terms are governed by the laws of India. Any dispute that we cannot settle by talking will be dealt with by the courts at {{jurisdiction}}.',
        },
      ],
    },
    {
      id: 'changes-to-terms',
      title: 'Changes to these terms',
      blocks: [
        {
          kind: 'p',
          text: 'We may update these terms from time to time. The date at the top shows the latest version. A booking already confirmed follows the terms that applied when it was confirmed, unless you agree otherwise.',
        },
      ],
    },
    {
      id: 'contact-us',
      title: 'Contact',
      blocks: [{ kind: 'p', text: 'Questions about these terms or your booking? Reach us using the details below.' }],
    },
  ],
};

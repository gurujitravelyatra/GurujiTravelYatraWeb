import { childAgeRange, fareClasses, fareTiers, tourPhotos } from '../tour-detail';

/** Round 7 — what the redesigned tour page reads from the CRM tour. */

const MEDIA = 'https://media.gurujitravelyatra.com/tour-images';

describe('tourPhotos', () => {
  it('puts the cover first, then the gallery, without repeats, and labels each "<tour> photo N"', () => {
    const photos = tourPhotos({
      name: 'Test Tour',
      coverImageUrl: `${MEDIA}/cover.jpg`,
      gallery: [
        { url: `${MEDIA}/cover.jpg`, alt: '' },
        { url: `${MEDIA}/two.jpg`, alt: 'CRM alt' },
      ],
    });
    expect(photos).toEqual([
      { url: `${MEDIA}/cover.jpg`, alt: 'Test Tour photo 1' },
      { url: `${MEDIA}/two.jpg`, alt: 'Test Tour photo 2' },
    ]);
  });

  it('drops unsafe and empty URLs, so a tour can end up with no photos', () => {
    expect(
      tourPhotos({ name: 'T', coverImageUrl: 'javascript:alert(1)', gallery: [{ url: 'https://evil.example/x.jpg', alt: '' }, { url: '', alt: '' }] })
    ).toEqual([]);
  });
});

describe('fare tiers (Round 7, Part E)', () => {
  // Shaped like the live CRM's tiers: the child age range lives inside the label.
  const OPTIONS = [
    { label: 'Sleeper Non Ac Train', note: 'per person', price: { amount: 17499, currency: 'INR' } },
    { label: '3AC Sleeper Train', note: 'per person', price: { amount: 19499, currency: 'INR' } },
    { label: 'Sleeper Non AC Train ( 6 to 10 years child )', note: 'per person', price: { amount: 13999, currency: 'INR' } },
    { label: '3AC Sleeper Train ( 6 to 10 years child )', note: 'per person', price: { amount: 15999, currency: 'INR' } },
    { label: 'Free tier', note: '', price: { amount: 0, currency: 'INR' } },
  ];

  it('reads adult and child tiers, the child age note and range, and drops a tier with no price', () => {
    const tiers = fareTiers(OPTIONS);
    expect(tiers.map((tier) => [tier.name, tier.kind, tier.ageNote, tier.amount])).toEqual([
      ['Sleeper Non Ac Train', 'adult', null, 17499],
      ['3AC Sleeper Train', 'adult', null, 19499],
      ['Sleeper Non AC Train', 'child', '6 to 10 years child', 13999],
      ['3AC Sleeper Train', 'child', '6 to 10 years child', 15999],
    ]);
    // "per person" alone repeats the card's own line, so it is not kept as a note.
    expect(tiers[0].note).toBe('');
    expect(childAgeRange(tiers)).toEqual({ min: 6, max: 10 });
  });

  it('pairs each adult class with its child price, ignoring case and spacing', () => {
    expect(fareClasses(fareTiers(OPTIONS)).map((item) => [item.name, item.adult, item.child])).toEqual([
      ['Sleeper Non Ac Train', 17499, 13999],
      ['3AC Sleeper Train', 19499, 15999],
    ]);
  });

  it('keeps a useful CRM note, and has no child range when there are no child tiers', () => {
    const tiers = fareTiers([{ label: 'SL Non AC - 3 Sharing', note: 'per person - 3 Sharing in room', price: { amount: 15999, currency: 'INR' } }]);
    expect(tiers[0]).toMatchObject({ kind: 'adult', note: 'per person - 3 Sharing in room' });
    expect(childAgeRange(tiers)).toBeNull();
    expect(fareClasses(tiers)[0].child).toBeNull();
  });
});

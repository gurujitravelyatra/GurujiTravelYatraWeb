import { tourPhotos } from '../tour-detail';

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

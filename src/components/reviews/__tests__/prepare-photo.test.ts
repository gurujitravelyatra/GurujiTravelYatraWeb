import { REVIEW_MESSAGES, REVIEW_PHOTO_MAX_BYTES } from '@/lib/review-form-rules';

import { PHOTO_LONGEST_SIDE, PhotoProblem, preparePhoto } from '../prepare-photo';

/** Round 6, Part 4 — the in-browser photo shrink, with the browser's image decoding and canvas faked (jsdom has neither). */

const drawImage = jest.fn();
let decodable = true;

function sized(file: File, bytes: number): File {
  Object.defineProperty(file, 'size', { value: bytes });
  return file;
}

beforeEach(() => {
  decodable = true;
  drawImage.mockReset();
  (global as unknown as { createImageBitmap: unknown }).createImageBitmap = jest.fn(async () => {
    if (!decodable) throw new Error('cannot decode');
    return { width: 4000, height: 3000, close: jest.fn() };
  });
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({ fillRect: jest.fn(), drawImage, fillStyle: '' } as unknown as CanvasRenderingContext2D);
  jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback: BlobCallback) {
    callback(new Blob([new Uint8Array(500)], { type: 'image/jpeg' }));
  });
  URL.createObjectURL = jest.fn(() => 'blob:preview');
});
afterEach(() => jest.restoreAllMocks());

describe('preparePhoto', () => {
  it('shrinks a big photo to 2048px on its longest side and re-saves it as JPEG', async () => {
    const result = await preparePhoto(sized(new File(['x'], 'IMG_1.png', { type: 'image/png' }), 8 * 1024 * 1024));
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, PHOTO_LONGEST_SIDE, 1536);
    expect(result.file.name).toBe('IMG_1.jpg');
    expect(result.file.type).toBe('image/jpeg');
    expect(result.file.size).toBe(500);
    expect(result.previewUrl).toBe('blob:preview');
  });

  it('accepts a photo whose type the phone left empty, by its extension', async () => {
    await expect(preparePhoto(new File(['x'], 'IMG_2.JPG', { type: '' }))).resolves.toMatchObject({ previewUrl: 'blob:preview' });
  });

  it('sends a HEIC the browser cannot draw as it is (no thumbnail), if it is under 10 MB', async () => {
    decodable = false;
    const heic = new File(['x'], 'IMG_3.HEIC', { type: 'image/heic' });
    const result = await preparePhoto(heic);
    expect(result.file).toBe(heic);
    expect(result.previewUrl).toBeNull();
  });

  it('refuses a HEIC over 10 MB it cannot shrink', async () => {
    decodable = false;
    await expect(preparePhoto(sized(new File(['x'], 'big.heic', { type: 'image/heic' }), REVIEW_PHOTO_MAX_BYTES + 1))).rejects.toThrow(
      `"big.heic" ${REVIEW_MESSAGES.photoSize}`
    );
  });

  it('refuses a file that is not a photo, and a "photo" that cannot be read', async () => {
    await expect(preparePhoto(new File(['x'], 'notes.pdf', { type: 'application/pdf' }))).rejects.toBeInstanceOf(PhotoProblem);
    decodable = false;
    await expect(preparePhoto(new File(['x'], 'broken.jpg', { type: 'image/jpeg' }))).rejects.toThrow(`"broken.jpg" ${REVIEW_MESSAGES.photoType}`);
  });
});

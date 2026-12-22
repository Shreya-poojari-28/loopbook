// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeXhr } from '@/test/fakeXhr.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const SIGNATURE = {
  uploadUrl: 'https://api.cloudinary.com/v1_1/demo/image/upload',
  apiKey: 'key',
  timestamp: 1700000000,
  signature: 'sig',
  folder: 'loopbook/test',
  allowedFormats: 'jpg,png,webp',
  maxBytes: 5 * 1024 * 1024,
};

let calls;
let signatureReply;
beforeEach(() => {
  calls = [];
  signatureReply = () => jsonResponse(200, { success: true, data: SIGNATURE });
  FakeXhr.install(vi);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      const body = req.method === 'GET' ? null : await req.clone().text();
      calls.push({ method: req.method, path: pathname, body: body ? JSON.parse(body) : null });
      if (pathname === '/api/v1/categories') {
        return jsonResponse(200, {
          success: true,
          data: [{ id: 'c1', name: 'Amigurumi', slug: 'amigurumi' }],
        });
      }
      if (pathname === '/api/v1/uploads/signature') return signatureReply();
      if (req.method === 'POST' && pathname === '/api/v1/designs') {
        return jsonResponse(201, {
          success: true,
          data: { ...JSON.parse(body), id: 'd9', slug: 'bee', owner: null },
        });
      }
      return jsonResponse(404, {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Not found' },
      });
    }),
  );
});

const admin = {
  auth: { status: 'signedIn', user: { id: 'a1', name: 'Shreya', role: 'admin' }, accessToken: 't' },
};

const photo = (name, type = 'image/jpeg', size = 2000) => {
  const f = new File(['x'], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

const choose = (...files) =>
  fireEvent.change(screen.getByTestId('photo-input'), { target: { files } });

const finish = (xhr, n) =>
  act(() =>
    xhr.respond(200, {
      secure_url: `https://res.cloudinary.com/demo/image/upload/v1/loopbook/test/p${n}.jpg`,
      public_id: `loopbook/test/p${n}`,
    }),
  );

// Pastes the text instead of typing it key by key: each key re-renders the form, which adds up
// to seconds when every test file runs at once.
const fill = async (user, field, text) => {
  await user.click(field);
  await user.paste(text);
};

async function openEditor() {
  renderApp('/admin/designs/new', admin);
  await screen.findByRole('button', { name: 'Choose photos' });
}

describe('photo uploader in the design editor', () => {
  // A whole flow through the real app in React's dev build: about 1.5 s alone, but 3.5–5.5 s while
  // every other test file runs too, which is at or past the 5 s default.
  it(
    'uploads with progress, then asks for alt text and saves the photos',
    { timeout: 15_000 },
    async () => {
      const user = userEvent.setup();
      await openEditor();

      choose(photo('bee.jpg'), photo('bee-side.png', 'image/png'));
      await waitFor(() => expect(FakeXhr.requests).toHaveLength(2));
      expect(calls.filter((c) => c.path === '/api/v1/uploads/signature')).toHaveLength(2);

      act(() => FakeXhr.requests[0].progress(40));
      expect(screen.getByRole('progressbar', { name: 'Uploading bee.jpg' })).toHaveAttribute(
        'aria-valuenow',
        '40',
      );
      expect(screen.getByText('Waiting for photos to upload…')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();

      finish(FakeXhr.requests[0], 1);
      finish(FakeXhr.requests[1], 2);

      const photos = await screen.findByRole('list', { name: 'Photos' });
      expect(within(photos).getAllByRole('listitem')).toHaveLength(2);
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      expect(screen.getByText('1 more can be added.', { exact: false })).toBeInTheDocument();

      await fill(user, screen.getByLabelText(/^Title/), 'Bee');
      await user.selectOptions(screen.getByLabelText(/^Category/), 'Amigurumi');
      await user.selectOptions(screen.getByLabelText(/^Difficulty/), 'Easy');
      await user.click(screen.getByRole('button', { name: 'Publish' }));
      // Alt text is required for each photo.
      expect(
        await screen.findAllByText('Describe the photo for people who can’t see it'),
      ).toHaveLength(2);

      await fill(user, screen.getByLabelText('Alt text for photo 1'), 'Yellow crochet bee');
      await fill(user, screen.getByLabelText('Alt text for photo 2'), 'The bee from the side');
      await user.click(screen.getByRole('button', { name: 'Make photo 2 the cover' }));
      await user.click(screen.getByRole('button', { name: 'Publish' }));

      await waitFor(() =>
        expect(calls.some((c) => c.method === 'POST' && c.path === '/api/v1/designs')).toBe(true),
      );
      const post = calls.find((c) => c.method === 'POST' && c.path === '/api/v1/designs');
      expect(post.body.images).toEqual([
        {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/loopbook/test/p2.jpg',
          publicId: 'loopbook/test/p2',
          alt: 'The bee from the side',
        },
        {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/loopbook/test/p1.jpg',
          publicId: 'loopbook/test/p1',
          alt: 'Yellow crochet bee',
        },
      ]);
    },
  );

  it('refuses wrong files and keeps to 3 photos', async () => {
    await openEditor();

    choose(photo('IMG_1.HEIC', 'image/heic'), photo('huge.jpg', 'image/jpeg', 8 * 1024 * 1024));
    expect(
      await screen.findByText(/IMG_1\.HEIC: iPhone HEIC photos can’t be used/),
    ).toBeInTheDocument();
    expect(screen.getByText(/huge\.jpg: This photo is 8\.0 MB/)).toBeInTheDocument();
    expect(FakeXhr.requests).toHaveLength(0);

    choose(photo('1.jpg'), photo('2.jpg'), photo('3.jpg'), photo('4.jpg'));
    expect(
      await screen.findByText('Only 3 more photos fit, so 1 was left out.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(FakeXhr.requests).toHaveLength(3));
    // Full: no more drop zone.
    expect(screen.queryByRole('button', { name: 'Choose photos' })).not.toBeInTheDocument();

    FakeXhr.requests.forEach((xhr, i) => finish(xhr, i + 1));
    expect(
      await screen.findByText('3 of 3 photos. Remove one to add another.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remove photo 3' }));
    expect(screen.getByRole('button', { name: 'Choose photos' })).toBeInTheDocument();
  });

  it('lets you retry a failed upload or cancel one', async () => {
    const user = userEvent.setup();
    await openEditor();

    choose(photo('bee.jpg'), photo('slow.jpg'));
    await waitFor(() => expect(FakeXhr.requests).toHaveLength(2));
    act(() => FakeXhr.requests[0].respond(500, { error: { message: 'Server error' } }));
    expect(
      await screen.findByText('The photo couldn’t be uploaded. Try again.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel slow.jpg' }));
    expect(FakeXhr.requests[1].aborted).toBe(true);
    expect(screen.queryByText('slow.jpg')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(FakeXhr.requests).toHaveLength(3));
    finish(FakeXhr.requests[2], 7);
    expect(await screen.findByLabelText('Alt text for photo 1')).toBeInTheDocument();
    expect(screen.queryByText('bee.jpg')).not.toBeInTheDocument();
  });

  it('shows why the API refused to sign', async () => {
    signatureReply = () =>
      jsonResponse(429, {
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Too many uploads. Try again in a few minutes.' },
      });
    await openEditor();

    choose(photo('bee.jpg'));
    expect(
      await screen.findByText('Too many uploads. Try again in a few minutes.'),
    ).toBeInTheDocument();
    expect(FakeXhr.requests).toHaveLength(0);
  });
});

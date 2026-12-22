/**
 * A stand-in for XMLHttpRequest in tests: records each request so the test can report
 * progress and answer it. `FakeXhr.install()` swaps it in; `FakeXhr.requests` lists them.
 */
export class FakeXhr {
  static requests = [];

  static install(vi) {
    FakeXhr.requests = [];
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
  }

  upload = {};
  status = 0;
  responseText = '';

  open(method, url) {
    this.method = method;
    this.url = url;
  }

  send(body) {
    this.body = body;
    FakeXhr.requests.push(this);
  }

  abort() {
    this.aborted = true;
    this.onabort?.();
  }

  progress(loaded, total = 100) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total });
  }

  respond(status, data) {
    this.status = status;
    this.responseText = JSON.stringify(data);
    this.onload?.();
  }
}

// Placeholder controller so the OS can be developed with ?open. The desk engineer replaces this file.
(() => {
  const body = document.body, fire = n => dispatchEvent(new CustomEvent(n));
  window.__desk = {
    get full() { return body.classList.contains('full'); },
    enter() { if (!this.full) { body.classList.add('full'); fire('desk:entered'); } },
    leave() { body.classList.remove('full'); fire('desk:left'); },
    setQuality() { }
  };
  if (new URLSearchParams(location.search).has('open')) window.__desk.enter();
  document.getElementById('deskEnter').onclick = () => window.__desk.enter();
})();

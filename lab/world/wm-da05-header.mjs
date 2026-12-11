// Optional decorative identity; no dependency of the map bootstrap.
const image = document.getElementById('wm-hdr01');
if (image) {
  image.addEventListener('load', () => {
    image.hidden = false;
    document.body.dataset.hdr01 = 'ready';
  });
  image.addEventListener('error', () => {
    image.hidden = true;
    document.body.dataset.hdr01 = 'unavailable';
  });
  image.src = new URL('../../assets/world/ornaments/HDR01-RB-atlas-du-monde.png', import.meta.url).href;
}

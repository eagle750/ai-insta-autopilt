/** R2 object keys for Instagram media (keep in sync with CDN cache-busting). */

export function buildR2KeyFeedDiagram(slotIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/diagram-${unique}.png`;
}

export function buildR2KeyCarousel(slotIndex: number, slideIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/carousel-s${slideIndex}-${unique}.png`;
}

export function buildR2KeyReel(slotIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/reel.mp4`;
}

export function buildR2KeyStory(slotIndex: number): string {
  const d = new Date();
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `instagram/${yyyy}-${mm}-${dd}/slot-${slotIndex}/story-${unique}.png`;
}

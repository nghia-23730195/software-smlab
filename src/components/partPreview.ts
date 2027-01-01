// Transparent stills from the installed Wokwi elements, embedded for offline SVG export.
const previews = import.meta.glob<string>('../assets/wokwi/*.png', {
  eager: true,
  query: '?inline',
  import: 'default',
});

// Exact vector SVG from @wokwi/elements BuzzerElement.renderSVG() (replaces 18x18 music-note capture)
const BUZZER_SVG =
  '<svg width="64.3" height="75.6" viewBox="0 0 17 20" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="m7.23 16.5v3.5" fill="none" stroke="#111" stroke-width=".55"/>' +
  '<path d="m9.77 16.5v3.5" fill="none" stroke="#ef4444" stroke-width=".55"/>' +
  '<g stroke="#000">' +
  '<ellipse cx="8.5" cy="8.5" rx="8.15" ry="8.15" fill="#1a1a1a" stroke-width=".7"/>' +
  '<circle cx="8.5" cy="8.5" r="6.35" fill="none" stroke="#333" stroke-width=".3"/>' +
  '<circle cx="8.5" cy="8.5" r="4.35" fill="none" stroke="#333" stroke-width=".3"/>' +
  '<circle cx="8.5" cy="8.5" r="1.38" fill="#ccc" stroke-width=".25"/>' +
  '</g></svg>';

const BUZZER_DATA_URI = `data:image/svg+xml;base64,${btoa(BUZZER_SVG)}`;

export function partPreview(tag: string): string | undefined {
  if (tag === 'wokwi-buzzer') return BUZZER_DATA_URI;
  return previews[`../assets/wokwi/${tag}.png`];
}

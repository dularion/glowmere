/**
 * Playing by touch, on a tablet: a thumb stick in the lower left corner for walking, and in the lower right a
 * button for jumping, one that picks the next creature as a target (the Tab key) and one that uses whatever is near
 * (the E key). Turning the camera and tapping people and things already work through the pointer, and two fingers
 * on the picture zoom. The controls only show on a device that is touched.
 */

/** Where the thumb holds the stick: -1 to 1 to the right and downwards, both 0 when it is let go. */
export interface Stick {
  x: number;
  y: number;
}

export function buildTouch(act: { jump(): void; target(): void; use(): void }): Stick {
  const stick: Stick = { x: 0, y: 0 };
  const base = document.getElementById('stick') as HTMLElement;
  const knob = document.getElementById('stick-knob') as HTMLElement;
  const reveal = (): void => document.body.classList.add('touch');
  if (window.matchMedia('(pointer: coarse)').matches) reveal();
  // A device with both a mouse and a touch screen shows them from the first touch on.
  window.addEventListener('pointerdown', (event) => event.pointerType === 'touch' && reveal(), { passive: true });

  let held: number | null = null;
  const place = (event: PointerEvent): void => {
    const box = base.getBoundingClientRect();
    const reach = box.width / 2;
    let x = (event.clientX - (box.left + reach)) / reach;
    let y = (event.clientY - (box.top + reach)) / reach;
    const far = Math.hypot(x, y);
    if (far > 1) {
      x /= far;
      y /= far;
    }
    // A small dead middle, so a resting thumb does not creep.
    const still = Math.hypot(x, y) < 0.18;
    stick.x = still ? 0 : x;
    stick.y = still ? 0 : y;
    knob.style.translate = `${x * reach * 0.62}px ${y * reach * 0.62}px`;
  };
  const release = (): void => {
    held = null;
    stick.x = stick.y = 0;
    knob.style.translate = '0 0';
  };
  base.addEventListener('pointerdown', (event) => {
    held = event.pointerId;
    base.setPointerCapture(event.pointerId);
    place(event);
  });
  base.addEventListener('pointermove', (event) => event.pointerId === held && place(event));
  // However the thumb leaves, the stick goes back to the middle: lifted here, lifted elsewhere, or taken away by the browser.
  base.addEventListener('lostpointercapture', release);
  for (const end of ['pointerup', 'pointercancel'] as const) window.addEventListener(end, (event) => event.pointerId === held && release());
  for (const [id, press] of [['touch-jump', act.jump], ['touch-target', act.target], ['touch-use', act.use]] as const) {
    (document.getElementById(id) as HTMLElement).addEventListener('pointerdown', (event) => {
      event.preventDefault();
      press();
    });
  }
  // A tablet's browser zooms the whole page whatever the page asks for: with two fingers, or by itself when a text
  // field is touched. A zoomed game lies half outside the screen. So whenever the page is found zoomed it is put back:
  // the browser takes the page's scale anew when it is told again how wide the page is. Pinching is not forbidden
  // (src/style.css), so if this should not work on some device, two fingers on the bar still bring the page back.
  const eye = window.visualViewport;
  const said = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (eye && said) {
    const plain = said.content;
    let busy = false;
    const unzoom = (): void => {
      if (busy || eye.scale < 1.02) return;
      busy = true;
      said.content = `${plain}, minimum-scale=1`;
      window.setTimeout(() => {
        said.content = plain;
        busy = false;
      }, 300);
    };
    eye.addEventListener('resize', unzoom);
    window.addEventListener('pageshow', unzoom);
    unzoom();
  }
  return stick;
}

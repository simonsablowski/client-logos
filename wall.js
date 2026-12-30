// Relative size of a logo per priority (1 is the most important).
// The factor applies to width and height, so the area grows with its square.
const SCALE = { 1: 3, 2: 2, 3: 1, 4: 0.75 };

// Space around each logo, relative to the base size.
const GAP = { x: 0.5, y: 0.4 };

// Height in pixels of the line between two priorities. Keep in sync with styles.css.
const DIVIDER_HEIGHT = 1;

const wall = document.getElementById('wall');

// Resolves with the logo's elements once the image has loaded or failed.
function createEntry({ name, logo, url, priority }) {
  const item = document.createElement('li');
  const image = new Image();
  image.alt = name;

  let content = image;
  if (url) {
    content = document.createElement('a');
    content.href = url;
    content.append(image);
  }
  item.append(content);

  const entry = { item, image, priority, scale: SCALE[priority] ?? SCALE[4], ratio: 2 };

  return new Promise((resolve) => {
    image.onload = () => {
      entry.ratio = image.naturalWidth / image.naturalHeight || entry.ratio;
      resolve(entry);
    };
    image.onerror = () => {
      item.textContent = name;
      resolve(entry);
    };
    image.src = `logos/${encodeURIComponent(logo)}`;
  });
}

// Logos of the same priority get the same area, whatever their shape.
function boxes(entries, unit) {
  return entries.map(({ scale, ratio }) => {
    const width = unit * scale * Math.sqrt(ratio);
    const height = (unit * scale) / Math.sqrt(ratio);
    return {
      width,
      height,
      outerWidth: Math.floor(width + unit * GAP.x),
      outerHeight: Math.floor(height + unit * GAP.y),
    };
  });
}

// Wraps the boxes into rows the way flexbox does and checks that they all fit.
// Every priority starts a new row below a divider line.
function fits(entries, candidates, width, height) {
  let rowWidth = 0;
  let rowHeight = 0;
  let totalHeight = 0;
  candidates.forEach((box, index) => {
    const startsGroup = index > 0 && entries[index].priority !== entries[index - 1].priority;
    if (startsGroup) {
      totalHeight += rowHeight + DIVIDER_HEIGHT;
      rowWidth = 0;
      rowHeight = 0;
    } else if (rowWidth + box.outerWidth > width) {
      totalHeight += rowHeight;
      rowWidth = 0;
      rowHeight = 0;
    }
    rowWidth += box.outerWidth;
    rowHeight = Math.max(rowHeight, box.outerHeight);
  });
  const tooWide = candidates.some((box) => box.outerWidth > width);
  return !tooWide && totalHeight + rowHeight <= height;
}

// Finds the largest base size at which every logo fits into the available space.
function layout(entries) {
  const { clientWidth: width, clientHeight: height } = wall;
  let low = 0;
  let high = Math.max(width, height);
  for (let step = 0; step < 30; step++) {
    const middle = (low + high) / 2;
    if (fits(entries, boxes(entries, middle), width, height)) low = middle;
    else high = middle;
  }

  boxes(entries, low).forEach((box, index) => {
    const { item, image } = entries[index];
    item.style.width = `${box.outerWidth}px`;
    item.style.height = `${box.outerHeight}px`;
    image.style.width = `${box.width}px`;
    image.style.height = `${box.height}px`;
  });
}

async function main() {
  const response = await fetch('clients.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`clients.json: HTTP ${response.status}`);
  const { clients } = await response.json();

  // Highest priority first. The sort is stable, so equal priorities keep the file order.
  const sorted = [...clients].sort((a, b) => a.priority - b.priority);
  const entries = await Promise.all(sorted.map(createEntry));
  // A purely visual line between two priorities, hidden from assistive technology.
  const items = entries.flatMap((entry, index) => {
    if (index === 0 || entry.priority === entries[index - 1].priority) return [entry.item];
    const divider = document.createElement('li');
    divider.className = 'divider';
    divider.setAttribute('aria-hidden', 'true');
    return [divider, entry.item];
  });
  wall.replaceChildren(...items);

  // Runs once on start and again whenever the available space changes.
  new ResizeObserver(() => layout(entries)).observe(wall);
}

main().catch((error) => {
  console.error(error);
  const message = document.createElement('p');
  message.className = 'message';
  message.textContent = 'The client logos could not be loaded.';
  wall.replaceWith(message);
});

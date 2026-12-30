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

// Splits the widths, kept in order, into as few rows as possible and then
// evens out those rows, so that no row is left much emptier than the others.
function balance(widths, width) {
  let count = 1;
  let used = 0;
  for (const next of widths) {
    if (used + next > width) {
      count++;
      used = 0;
    }
    used += next;
  }

  // best[i] is the lowest cost of putting the first i logos into the rows so far,
  // where the cost is the sum of the squared free space of every row.
  let best = [0, ...widths.map(() => Infinity)];
  const starts = [];
  for (let row = 0; row < count; row++) {
    const next = best.map(() => Infinity);
    const from = [];
    for (let end = 1; end <= widths.length; end++) {
      let sum = 0;
      for (let begin = end - 1; begin >= 0; begin--) {
        sum += widths[begin];
        if (sum > width) break;
        const cost = best[begin] + (width - sum) ** 2;
        if (cost < next[end]) {
          next[end] = cost;
          from[end] = begin;
        }
      }
    }
    best = next;
    starts.push(from);
  }

  // Walks back from the last row to collect the number of logos in each row.
  const lengths = [];
  for (let row = count - 1, end = widths.length; row >= 0; row--) {
    lengths.unshift(end - starts[row][end]);
    end = starts[row][end];
  }
  return lengths;
}

// Arranges the boxes into rows. Every priority starts a new row.
function arrange(entries, candidates, width) {
  const rows = [];
  let start = 0;
  for (let end = 1; end <= entries.length; end++) {
    if (end < entries.length && entries[end].priority === entries[start].priority) continue;
    const group = candidates.slice(start, end);
    let offset = 0;
    for (const length of balance(group.map((box) => box.outerWidth), width)) {
      rows.push(group.slice(offset, offset + length));
      offset += length;
    }
    start = end;
  }
  return rows;
}

// Checks that all rows and the divider lines between the priorities fit.
function fits(entries, candidates, width, height) {
  if (candidates.some((box) => box.outerWidth > width)) return false;
  const dividers = new Set(entries.map((entry) => entry.priority)).size - 1;
  const rowsHeight = arrange(entries, candidates, width).reduce(
    (total, row) => total + Math.max(...row.map((box) => box.outerHeight)),
    0,
  );
  return rowsHeight + dividers * DIVIDER_HEIGHT <= height;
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

  // Each item gets an equal share of its row's free space, which fills the row
  // and so makes flexbox wrap exactly where the balanced rows end.
  const final = boxes(entries, low);
  for (const row of arrange(entries, final, width)) {
    const free = width - row.reduce((total, box) => total + box.outerWidth, 0);
    for (const box of row) box.itemWidth = box.outerWidth + Math.floor(free / row.length);
  }
  final.forEach((box, index) => {
    const { item, image } = entries[index];
    item.style.width = `${box.itemWidth}px`;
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

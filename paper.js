const grid = document.querySelector("#fine-grid");
const writings = document.getElementById("writings");
const svgNS = "http://www.w3.org/2000/svg";

// Each bend starts and ends level with the straight parts of its row.
const bends = [
  "M0 0 C14 0 22 4.5 40 4.5 S72 0 96 0",
  "M0 0 C9 0 15 -4 27 -4 C41 -4 47 3.5 60 3.5 S82 0 96 0",
  "M0 0 C7 0 10 3.5 18 3.5 C29 3.5 32 -3 42 -3 S56 2 66 2 S87 0 96 0",
];
const waves = [
  "M0 0 C5 0 7 3 12 3 S22 -6 29 -6 S41 7 48 7 S60 -6 67 -6 S79 3 84 3 S91 0 96 0",
  "M0 0 C4 0 6 -3 10 -3 S18 5 23 5 S31 -7 37 -7 S45 7 51 7 S60 -6 65 -6 S73 4 78 4 S85 -2 89 -2 S93 0 96 0",
];
const kinks = [
  "M0 0 H9 L20 1 L29 -3 L37 4 L45 1 L55 2 L67 -1 Q77 0 85 0 H96",
  "M0 0 H12 Q18 0 24 -1 L34 -3 L42 2 L47 -1 L57 3 L70 0.5 Q84 0 96 0",
];

// Where each pencil stroke leaves its row and how far it falls at the page edge.
const writingsStrokes = [
  { reach: 128, drop: 18 },
  { reach: 115, drop: 22 },
  { reach: 136, drop: 20 },
  { reach: 122, drop: 16 },
];

// Keep the random choices stable when the window is resized.
const groups = [];
const firstSide = Math.floor(Math.random() * 2);
function lineGroup(index) {
  // Stagger the ripples so both sides get a mix of waves and quieter bends.
  const curves = index % 4 === 0 || index % 4 === 3 ? waves : bends;
  return groups[index] ??= {
    slot: 1 + Math.floor(Math.random() * 3),
    fromRight: (index + firstSide) % 2 === 1,
    flip: Math.random() < 0.5 ? -1 : 1,
    curve: curves[Math.floor(Math.random() * curves.length)],
    kink: kinks[Math.floor(Math.random() * kinks.length)],
    depth: 128 + Math.random() * 56,
    duration: 4 + Math.random() * 5,
    delay: -Math.random() * 12,
  };
}

function drawGrid() {
  const { width, height, top } = grid.getBoundingClientRect();
  const section = writings.getBoundingClientRect();
  const sectionTop = section.top - top;
  const bandBottom = sectionTop + writingsStrokes.length * 32;
  const drawing = document.createDocumentFragment();
  const fineRows = [];
  const majorRows = [];

  const inset = Math.min(32, width * 0.045);
  for (let i = 0, y = 16.5; y < height; i++, y += 32) {
    const slot = i % 4;
    const rows = slot === 0 ? majorRows : fineRows;
    if (y >= sectionTop && y < bandBottom) {
      const {reach, drop} = writingsStrokes[Math.floor((y - sectionTop) / 32)];
      const span = Math.min(reach, width * 0.25);
      rows.push(`M0 ${y + drop} Q${span / 2} ${y} ${span} ${y} H${width}`);
      if (slot === 0) {
        const crossX = 16.5;
        const crossY = y + drop * (1 - crossX / span) ** 2;
        const mark = document.createElementNS(svgNS, "path");
        mark.setAttribute("d", `M${crossX - 4} ${crossY}h8 M${crossX} ${crossY - 4}v8`);
        mark.setAttribute("stroke", "var(--cross)");
        drawing.append(mark);
        document.documentElement.style.setProperty("--curved-rule-y", y + "px");
      }
      continue;
    }
    if (slot === 0) {
      rows.push(`M0 ${y}H${width}`);
      continue;
    }
    const groupIndex = Math.floor(i / 4);
    const group = lineGroup(groupIndex);
    // The extra kink is on a different row and on the opposite side.
    const extra = groupIndex % 4 < 3 && slot === group.slot % 3 + 1;
    if ((!extra && slot !== group.slot) || y < 44 || y > height - 44) {
      rows.push(`M0 ${y}H${width}`);
      continue;
    }

    const depth = Math.min(group.depth, width * 0.23);
    const fromRight = extra ? !group.fromRight : group.fromRight;
    const left = fromRight ? width - inset - depth : inset;
    const right = left + depth;
    rows.push(`M0 ${y}H${left} M${right} ${y}H${width}`);

    const bend = document.createElementNS(svgNS, "path");
    bend.setAttribute("d", extra ? group.kink : group.curve);
    bend.setAttribute("class", "edge-bend");
    bend.style.setProperty("--duration", group.duration + "s");
    bend.style.setProperty("--delay", (group.delay - (extra ? 2 : 0)) + "s");

    const placement = document.createElementNS(svgNS, "g");
    const origin = fromRight ? right : left;
    const stretch = depth / 96 * (fromRight ? -1 : 1);
    placement.setAttribute("transform", `translate(${origin} ${y}) scale(${stretch} ${group.flip})`);
    placement.append(bend);
    drawing.append(placement);
  }

  for (const [rows, stroke] of [[fineRows, "var(--fine-rule)"], [majorRows, "var(--major-rule)"]]) {
    const rules = document.createElementNS(svgNS, "path");
    rules.setAttribute("d", rows.join(" "));
    rules.setAttribute("stroke", stroke);
    drawing.append(rules);
  }
  grid.replaceChildren(drawing);
  document.documentElement.classList.add("hand-drawn-grid");
}

const gridObserver = new ResizeObserver(drawGrid);
gridObserver.observe(grid);
gridObserver.observe(document.querySelector(".intro"), {box: "border-box"});
gridObserver.observe(writings, {box: "border-box"});

// Keep the next heading on a paper rule when text wraps or the gallery reflows.
const alignSections = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    const toNextRule = Math.ceil(contentRect.height / 32) * 32 - contentRect.height;
    const gap = target.id === "artsy-things" ? 64 : 0;
    target.style.paddingBottom = (gap + toNextRule) + "px";
  }
});
alignSections.observe(writings);
alignSections.observe(document.getElementById("artsy-things"));

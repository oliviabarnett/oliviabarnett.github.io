const grid = document.querySelector("#fine-grid");
const writings = document.getElementById("writings");
const svgNamespace = "http://www.w3.org/2000/svg";
const ruleSpacing = 32;
const rowsPerGroup = 4;
const firstRule = ruleSpacing / 2 + 0.5; // Center a one-pixel stroke on the CSS grid.

// Bend templates are 96 units wide and meet the straight row at both ends.
const bends = [
  "M0 0 C14 0 22 4.5 40 4.5 S72 0 96 0",
  "M0 0 C9 0 15 -4 27 -4 C41 -4 47 3.5 60 3.5 S82 0 96 0",
  "M0 0 C7 0 10 3.5 18 3.5 C29 3.5 32 -3 42 -3 S56 2 66 2 S87 0 96 0",
];
const waves = [
  "M0 0 C5 0 7 3 12 3 S22 -6 29 -6 S41 7 48 7 S60 -6 67 -6 S79 3 84 3 S91 0 96 0",
  "M0 0 C4 0 6 -3 10 -3 S18 5 23 5 S31 -7 37 -7 S45 7 51 7 S60 -6 65 -6 S73 4 78 4 S85 -2 89 -2 S93 0 96 0",
];
const loops = [
  "M0 0 C12 0 20 5 30 4 C39 3 51 -5 47 -12 C43 -19 33 -11 37 -4 C41 3 52 4 62 2 C74 0 85 0 96 0",
  "M0 0 C13 0 25 4 39 2 C49 0 66 -7 61 -13 C56 -19 48 -12 51 -5 C55 3 66 4 76 2 C84 0 91 0 96 0",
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
function createLineGroup(index) {
  // Stagger the ripples so both sides get a mix of waves and quieter bends.
  let curves = index % 4 === 0 || index % 4 === 3 ? waves : bends;
  if (index % 5 === 0) curves = loops;
  return {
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

function createPath(data, stroke) {
  const path = document.createElementNS(svgNamespace, "path");
  path.setAttribute("d", data);
  if (stroke) path.setAttribute("stroke", stroke);
  return path;
}

function placeWritingsCross(drawing, y, span, drop) {
  // Evaluate the quadratic stroke where it meets the first vertical rule.
  const crossY = y + drop * (1 - firstRule / span) ** 2;
  const cross = `M${firstRule - 4} ${crossY}h8 M${firstRule} ${crossY - 4}v8`;
  drawing.append(createPath(cross, "var(--cross)"));
  document.documentElement.style.setProperty("--curved-rule-y", `${y}px`);
}

function drawFineRow(drawing, rowIndex, y, bounds) {
  const groupIndex = Math.floor(rowIndex / rowsPerGroup);
  groups[groupIndex] ??= createLineGroup(groupIndex);
  const group = groups[groupIndex];
  const slot = rowIndex % rowsPerGroup;
  // When a group has a second bend, it sits on the opposite edge.
  const extraBend = groupIndex % 4 < 3 && slot === (group.slot % 3) + 1;
  if ((!extraBend && slot !== group.slot) || y < 44 || y > bounds.height - 44) {
    return `M0 ${y}H${bounds.width}`;
  }

  const inset = Math.min(32, bounds.width * 0.045);
  const depth = Math.min(group.depth, bounds.width * 0.23);
  const fromRight = extraBend ? !group.fromRight : group.fromRight;
  const left = fromRight ? bounds.width - inset - depth : inset;
  const right = left + depth;

  const bend = createPath(extraBend ? group.kink : group.curve);
  bend.classList.add("edge-bend");
  bend.style.setProperty("--duration", `${group.duration}s`);
  bend.style.setProperty("--delay", `${group.delay - (extraBend ? 2 : 0)}s`);

  const placement = document.createElementNS(svgNamespace, "g");
  const origin = fromRight ? right : left;
  const stretch = (fromRight ? -depth : depth) / 96;
  placement.setAttribute("transform", `translate(${origin} ${y}) scale(${stretch} ${group.flip})`);
  placement.append(bend);
  drawing.append(placement);
  return `M0 ${y}H${left} M${right} ${y}H${bounds.width}`;
}

function drawGrid() {
  const bounds = grid.getBoundingClientRect();
  const writingsTop = writings.getBoundingClientRect().top - bounds.top;
  const drawing = document.createDocumentFragment();
  const fineRows = [];
  const majorRows = [];

  for (let row = 0, y = firstRule; y < bounds.height; row++, y += ruleSpacing) {
    const isMajor = row % rowsPerGroup === 0;
    const stroke = writingsStrokes[Math.floor((y - writingsTop) / ruleSpacing)];
    if (stroke) {
      const span = Math.min(stroke.reach, bounds.width * 0.25);
      const rows = isMajor ? majorRows : fineRows;
      rows.push(`M0 ${y + stroke.drop} Q${span / 2} ${y} ${span} ${y} H${bounds.width}`);
      if (isMajor) placeWritingsCross(drawing, y, span, stroke.drop);
    } else if (isMajor) {
      majorRows.push(`M0 ${y}H${bounds.width}`);
    } else {
      fineRows.push(drawFineRow(drawing, row, y, bounds));
    }
  }
  drawing.append(createPath(fineRows.join(" "), "var(--fine-rule)"));
  drawing.append(createPath(majorRows.join(" "), "var(--major-rule)"));
  grid.replaceChildren(drawing);
  document.documentElement.classList.add("hand-drawn-grid");
}

const gridObserver = new ResizeObserver(drawGrid);
gridObserver.observe(grid);
gridObserver.observe(document.querySelector(".intro"), { box: "border-box" });
gridObserver.observe(writings, { box: "border-box" });

// Keep the next heading on a paper rule when text wraps or the gallery reflows.
const alignSections = new ResizeObserver(entries => {
  // Changing padding also resizes the observed SVG. Write after this resize pass.
  requestAnimationFrame(() => {
    for (const { target, contentRect } of entries) {
      const height = contentRect.height;
      const offset = Math.ceil(height / ruleSpacing) * ruleSpacing - height;
      target.style.setProperty("--rule-offset", `${offset}px`);
    }
  });
});
alignSections.observe(writings);
alignSections.observe(document.getElementById("paintings-and-drawings"));

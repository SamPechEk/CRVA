import { useId } from "react";
import type { ManualDiagram, DiagramNode } from "./model";
function wrap(text: string, limit: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    if (!lines.length || lines.at(-1)!.length + word.length + 1 > limit)
      lines.push(word);
    else lines[lines.length - 1] += " " + word;
  }
  return lines;
}
function nodeSize(node: DiagramNode, width: number, mobile: boolean) {
  const title = wrap(node.title, Math.floor((width - 28) / (mobile ? 10 : 9)));
  const lines = node.lines.flatMap((line) =>
    wrap(line, Math.floor((width - 28) / (mobile ? 9 : 8))),
  );
  return {
    title,
    lines,
    height:
      26 +
      title.length * (mobile ? 25 : 22) +
      lines.length * (mobile ? 23 : 20) +
      16,
  };
}
function DiagramSvg({
  diagram,
  mobile,
  prefix,
}: {
  diagram: ManualDiagram;
  mobile: boolean;
  prefix: string;
}) {
  const price = diagram.id === "precio";
  const width = mobile ? 360 : 760;
  const boxes = diagram.nodes.map((node, index) => {
    const w = mobile ? 304 : price && index < 3 ? 228 : 340;
    return { ...node, ...nodeSize(node, w, mobile), w, x: 0, y: 0 };
  });
  if (mobile) {
    let y = 18;
    boxes.forEach((box) => {
      box.x = 16;
      box.y = y;
      y += box.height + 36;
    });
  } else if (price) {
    boxes.slice(0, 3).forEach((box, index) => {
      box.x = 14 + index * 252;
      box.y = 16;
    });
    let y =
      Math.max(...boxes.slice(0, 3).map((box) => box.y + box.height)) + 45;
    boxes.slice(3).forEach((box) => {
      box.x = 210;
      box.y = y;
      y += box.height + 38;
    });
  } else {
    let y = 18;
    for (let row = 0; row < Math.ceil(boxes.length / 2); row++) {
      const pair = boxes.slice(row * 2, row * 2 + 2);
      pair.forEach((box, col) => {
        box.x = (row % 2 === 0 ? col : 1 - col) === 0 ? 16 : 404;
        box.y = y;
      });
      y += Math.max(...pair.map((box) => box.height)) + 44;
    }
  }
  const height = Math.max(...boxes.map((box) => box.y + box.height)) + 18;
  const id = prefix + (mobile ? "-mobile" : "-wide");
  return (
    <svg
      className={mobile ? "manual-diagram-mobile" : "manual-diagram-wide"}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={id + "-title " + id + "-description"}
    >
      <title id={id + "-title"}>{diagram.title}</title>
      <desc id={id + "-description"}>{diagram.description}</desc>
      <defs>
        <marker
          id={id + "-arrow"}
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M 0 0 L 8 4 L 0 8 z" fill="currentColor" />
        </marker>
      </defs>
      <g
        className="diagram-connectors"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        markerEnd={`url(#${id}-arrow)`}
      >
        {diagram.edges.map(([from, to]) => {
          const a = boxes.find((box) => box.id === from)!,
            b = boxes.find((box) => box.id === to)!;
          let d: string;
          if (mobile && price && boxes.indexOf(a) < 3)
            d = `M ${a.x + a.w} ${a.y + a.height / 2} H 340 V ${b.y + b.height / 2} H ${b.x + b.w + 3}`;
          else if (a.y === b.y) {
            const right = b.x > a.x;
            d = `M ${right ? a.x + a.w : a.x} ${a.y + a.height / 2} H ${right ? b.x - 3 : b.x + b.w + 3}`;
          } else {
            const x = a.x + a.w / 2,
              target = b.x + b.w / 2,
              y = a.y + a.height,
              mid = (y + b.y) / 2;
            d = `M ${x} ${y} V ${mid} H ${target} V ${b.y - 3}`;
          }
          return <path key={from + to} d={d} />;
        })}
      </g>
      {boxes.map((box) => (
        <g
          key={box.id}
          className={"diagram-node" + (box.passive ? " passive" : "")}
        >
          <rect x={box.x} y={box.y} width={box.w} height={box.height} rx="12" />
          <text
            x={box.x + box.w / 2}
            y={box.y + 29}
            textAnchor="middle"
            className="diagram-node-title"
            fontSize={mobile ? 20 : 18}
          >
            {box.title.map((line, index) => (
              <tspan
                key={index}
                x={box.x + box.w / 2}
                dy={index === 0 ? 0 : mobile ? 25 : 22}
              >
                {line}
              </tspan>
            ))}
          </text>
          <text
            x={box.x + box.w / 2}
            y={box.y + 29 + box.title.length * (mobile ? 25 : 22)}
            textAnchor="middle"
            className="diagram-node-detail"
            fontSize={mobile ? 18 : 16}
          >
            {box.lines.map((line, index) => (
              <tspan
                key={index}
                x={box.x + box.w / 2}
                dy={index === 0 ? 0 : mobile ? 23 : 20}
              >
                {line}
              </tspan>
            ))}
          </text>
        </g>
      ))}
    </svg>
  );
}
export function ProcessDiagram({ diagram }: { diagram: ManualDiagram }) {
  const id = useId().replaceAll(":", "");
  return (
    <figure className="manual-diagram">
      <figcaption>
        <h3>{diagram.title}</h3>
        <p>{diagram.description}</p>
      </figcaption>
      <DiagramSvg diagram={diagram} mobile={false} prefix={id} />
      <DiagramSvg diagram={diagram} mobile prefix={id} />
      {diagram.comparison && (
        <p className="manual-comparison">{diagram.comparison}</p>
      )}
    </figure>
  );
}

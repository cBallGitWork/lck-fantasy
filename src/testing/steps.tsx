import { isValidElement, useState, type ComponentProps, type ElementType, type ReactElement, type ReactNode } from "react";
import { expect } from "vitest";

// A stateful page taken through steps for a test, with no browser: each step presses what the page last drew.

/** The props `page` gives a part or a tag, the first of its kind on it, wherever it stands; with `where`, the first it holds for. */
export function given<T extends ElementType>(page: ReactNode, part: T, where: (props: ComponentProps<T>) => boolean = () => true): ComponentProps<T> {
  const find = (node: ReactNode): ReactElement | undefined => {
    if (Array.isArray(node)) return (node as ReactNode[]).map(find).find(Boolean);
    if (!isValidElement<{ children?: ReactNode; side?: ReactNode }>(node)) return undefined;
    return node.type === part && where(node.props as ComponentProps<T>) ? node : (find(node.props.side) ?? find(node.props.children));
  };
  const found = find(page);
  expect(found, `${typeof part === "string" ? part : part.name} on the page`).toBeDefined();
  return found!.props as ComponentProps<T>;
}

export type Step = (page: ReactNode) => void;

/** `draw`'s page with each step taken in turn: its hooks run inside this one component, whose render-phase updates re-run them with their state kept. */
export function Stepped({ draw, steps }: { draw: () => ReactNode; steps: Step[] }) {
  const [taken, setTaken] = useState(0);
  const page = draw();
  const step = steps[taken];
  if (step) {
    step(page);
    setTaken(taken + 1);
  }
  return page;
}

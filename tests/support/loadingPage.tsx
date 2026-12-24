// A page that loads before it draws, in the app's own frame: what tests/browser.test.ts opens to see where focus goes.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AppFrame, useFocusOnceLoaded } from "../../src/parts";

function LoadingPage() {
  useFocusOnceLoaded();
  return <main><h1>Loading page</h1></main>;
}

const LoadedPage = () => <main><h1>Loaded page</h1></main>;

function Pages() {
  const [path, setPath] = useState("/first");
  const [loaded, setLoaded] = useState(false);
  return (
    <AppFrame title="Focus" path={path}>
      <button type="button" onClick={() => setPath("/second")}>Go</button>
      <button type="button" onClick={() => setLoaded(true)}>Load</button>
      {loaded ? <LoadedPage /> : <LoadingPage />}
    </AppFrame>
  );
}

// In place of the page that is open.
const root = document.createElement("div");
document.body.replaceChildren(root);
createRoot(root).render(<Pages />);

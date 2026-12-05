"use client";

import { useId, useState } from "react";

export function Counter() {
  const id = useId();
  const [count, setCount] = useState(0);
  return (
    <div>
      <label htmlFor={id}>Counter input</label>
      <input id={id} defaultValue="MDX" />
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Count: {count}
      </button>
    </div>
  );
}

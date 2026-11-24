import React, { useState } from "react";

const RenderDemo = React.memo(function RenderDemo() {
  console.log("RenderDemo dirender");

  return (
    <div>
      Komponen RenderDemo
    </div>
  );
});

function RenderDemoContainer() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Jumlah klik: {count}</p>

      <button
        type="button"
        onClick={() => setCount((prev) => prev + 1)}
      >
        Tambah
      </button>

      <RenderDemo />
    </div>
  );
}

export default RenderDemoContainer;
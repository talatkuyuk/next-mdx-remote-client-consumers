import { createRoot } from "react-dom/client";
import { ClientSuite } from "./client-suite";
import generated from "./generated.json";
const root = document.getElementById("root");
if (!root) throw new Error("Root not found");
createRoot(root).render(<ClientSuite data={generated} />);

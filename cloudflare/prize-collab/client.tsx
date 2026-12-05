import { createRoot } from "react-dom/client";
import PrizeCollaboration from "../../src/app/prize-collab/workspace";

const app = document.querySelector("#app");
if (app) createRoot(app).render(<PrizeCollaboration />);

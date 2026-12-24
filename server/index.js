import { app } from "./app.js";
import { migrate } from "./db.js";
await migrate();
const port = process.env.PORT || 3000;
app.listen(port, () =>
  console.log("Sweety running at http://localhost:" + port),
);

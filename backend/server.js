const express = require("express");
const cors = require("cors");
const path = require('path');

const orderRoutes = require("./routes/orderRoutes");
const tableRoutes = require("./routes/tableRoutes");
const pdfRoutes = require("./routes/pdfRoutes");
const irViewRoutes = require("./routes/irView");

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json());

app.use("/api", orderRoutes);
app.use("/api", tableRoutes);
app.use("/api/pdf", pdfRoutes);
app.use("/irview", irViewRoutes);




const distFolder = path.join(__dirname, "../frontend/dist");
app.use(express.static(distFolder));

// Express 5 fallback
app.get("/{*any}", (req, res) => {
  res.sendFile(path.join(distFolder, "index.html"));
});


app.listen(5000, () => {
    console.log("Server running on http://10.0.0.139:5000");
});

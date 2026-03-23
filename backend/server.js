const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const connectDB = require("../backend/Config/db");
console.log(connectDB);

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./route/Authroutes"));
app.use("/api/complaints", require("./route/complaintRoutes"));

app.get("/", (req, res) => {
    res.send("Gram Mitra API Running...");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
require("dotenv").config();
const app = require("./src/app");
const connectToDB = require("./src/config/db");

const PORT = process.env.PORT || 3000;

connectToDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port no. ${PORT}`);
    });
}).catch((err) => {
    console.error("Failed to connect to database:", err);
});
import express, { type Express } from "express";
import "dotenv/config";
import path, { dirname } from "node:path";
import flash from "connect-flash";
import { fileURLToPath } from "node:url";

const app: Express = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Use flash middleware for flash messages
app.use(flash());

app.use(express.static(path.join(__dirname, "public/images")));
app.use(express.static(path.join(__dirname, "public/styles")));
app.use(express.static(path.join(__dirname, "public/scripts")));

app.get("/", (_, res) => res.send("Hello, world!"));

app.listen(PORT, (error) => {
  if (error) throw error;
  console.log("App is running...");
});

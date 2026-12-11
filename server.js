const http = require("http");
const net = require("net");
const { WebSocketServer } = require("ws");

const TARGET_HOST = "donutsmp.net";
const TARGET_PORT = 25565;
const RELAY_TOKEN = process.env.RELAY_TOKEN; // set in Railway, never commit it

const server = http.createServer((req, res) => {
  res.writeHead(200); res.end("relay up");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws, req) => {
  const url = new URL(req.url, "http://x");
  if (!RELAY_TOKEN || url.searchParams.get("token") !== RELAY_TOKEN) {
    ws.close(4401, "unauthorized");
    return;
  }

  const tcp = net.connect(TARGET_PORT, TARGET_HOST);
  tcp.on("data", (chunk) => ws.readyState === 1 && ws.send(chunk));
  tcp.on("close", () => ws.close());
  tcp.on("error", () => ws.close());

  ws.on("message", (data) => tcp.write(data));
  ws.on("close", () => tcp.destroy());
  ws.on("error", () => tcp.destroy());
});

server.listen(process.env.PORT || 8080);

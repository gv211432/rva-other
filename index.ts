// server.ts
import http from 'http';
import WebSocket, { WebSocketServer } from 'ws';

const PORT = 8080;
const clients: WebSocket[] = [];

const server = http.createServer((req, res) => {
  if (clients.length === 0) {
    res.writeHead(502);
    res.end('No tunnel client connected');
    return;
  }

  const client = clients[0]; // pick first client (extendable for load balancing)
  const requestChunks: Buffer[] = [];

  req.on('data', chunk => requestChunks.push(chunk));
  req.on('end', () => {
    const rawRequest = {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: Buffer.concat(requestChunks).toString(),
    };
    client?.send(JSON.stringify(rawRequest));

    client?.once('message', (message: string) => {
      const { status, headers, body } = JSON.parse(message);
      res.writeHead(status, headers);
      res.end(body);
    });
  });
});

const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  console.log('Client connected ✅');
  clients.push(ws);
  ws.on('close', () => {
    const idx = clients.indexOf(ws);
    if (idx >= 0) clients.splice(idx, 1);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});

// Shelf Rooms: a tiny booking server (plain Node, no dependencies).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const rooms = [
  { id: 'r1', name: 'Quiet room A', seats: 2 },
  { id: 'r2', name: 'Group room B', seats: 6 },
  { id: 'r3', name: 'Group room C', seats: 8 },
];
const bookings = []; // { id, roomId, member, start, hours }
const STAFF_KEY = process.env.STAFF_KEY;

function send(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function overlaps(a, b) {
  const aEnd = a.start + a.hours * 3600e3;
  const bEnd = b.start + b.hours * 3600e3;
  return a.roomId === b.roomId && a.start < bEnd && b.start < aEnd;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && url.pathname === '/api/rooms') {
    const minSeats = Number(url.searchParams.get('seats') || 0);
    return send(res, 200, rooms.filter((r) => r.seats >= minSeats));
  }
  if (req.method === 'POST' && url.pathname === '/api/bookings') {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      const b = JSON.parse(raw);
      if (!rooms.find((r) => r.id === b.roomId)) return send(res, 404, { error: 'no such room' });
      if (b.hours < 1 || b.hours > 4) return send(res, 400, { error: '1 to 4 hours' });
      if (bookings.some((x) => overlaps(x, b))) return send(res, 409, { error: 'room taken' });
      const booking = { id: String(bookings.length + 1), roomId: b.roomId, member: b.member, start: b.start, hours: b.hours };
      bookings.push(booking);
      // TODO: email the member a confirmation
      return send(res, 201, booking);
    });
    return;
  }
  if (req.method === 'DELETE' && url.pathname.startsWith('/api/admin/bookings/')) {
    if (req.headers['x-staff-key'] !== STAFF_KEY) return send(res, 403, { error: 'staff only' });
    const id = url.pathname.split('/').pop();
    const i = bookings.findIndex((x) => x.id === id);
    if (i < 0) return send(res, 404, { error: 'no such booking' });
    bookings.splice(i, 1);
    return send(res, 204, {});
  }
  if (req.method === 'GET' && url.pathname === '/') {
    return fs.createReadStream(path.join(__dirname, 'public', 'index.html')).pipe(res);
  }
  send(res, 404, { error: 'not found' });
});

server.listen(4000);

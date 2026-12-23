/* Verbinding tussen de spelers. De spelleider zendt op /c, de gasten op /h. */
(function () {
  'use strict';
  const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');

  class Net {
    constructor(room, isHost, onMessage, onStatus) {
      const cfg = window.LUDO_CONFIG, base = `${cfg.prefix}/${room}`;
      let servers = cfg.servers;
      // Alleen om lokaal te testen: ?server=ws://localhost:9001
      const test = new URLSearchParams(location.search).get('server');
      if (test && ['localhost', '127.0.0.1'].includes(location.hostname)) servers = [test];
      this.out = base + (isHost ? '/c' : '/h');
      const inn = base + (isHost ? '/h' : '/c'), seen = new Set();
      this.clients = servers.map(url => {
        const c = mqtt.connect(url, { clientId: 'ludo' + rid(14), clean: true, keepalive: 30, reconnectPeriod: 4000, connectTimeout: 10000, queueQoSZero: false });
        c.on('connect', () => c.subscribe(inn, err => { if (!err) { onStatus(this.online); this.onready && this.onready(); } }));
        c.on('close', () => onStatus(this.online));
        c.on('error', () => {});
        c.on('message', (_, data) => {
          let m; try { m = JSON.parse(data.toString()); } catch { return; }
          if (!m || typeof m.id !== 'string' || seen.has(m.id)) return; // zelfde bericht via andere server
          seen.add(m.id); if (seen.size > 500) seen.delete(seen.values().next().value);
          onMessage(m);
        });
        return c;
      });
    }
    get online() { return this.clients.some(c => c.connected); }
    send(msg) {
      const s = JSON.stringify({ ...msg, id: rid(10) });
      for (const c of this.clients) if (c.connected) c.publish(this.out, s, { qos: 0 });
    }
    close() { this.clients.forEach(c => c.end(true)); }
  }
  window.Net = Net; window.rid = rid;
})();

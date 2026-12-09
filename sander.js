// sander.js
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

let sock = null;
let isConnected = false;

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) =>
    rl.question(question, (ans) => { rl.close(); resolve(ans.trim()); })
  );
}

async function startPairing(phoneNumber) {
  const { state, saveCreds } = await useMultiFileAuthState('./session');
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    auth: state,
    browser: ['FROME ZERO', 'Chrome', '1.0.0'],
  });

  sock.ev.on('creds.update', saveCreds);

  if (!sock.authState.creds.registered) {
    const code = await sock.requestPairingCode(phoneNumber);
    console.log('\n\x1b[32m[ PAIRING CODE ]\x1b[0m => \x1b[1;33m' + code + '\x1b[0m\n');
    console.log('Masukkan kode di WhatsApp > Perangkat Tertaut > Tautkan dengan nomor telepon\n');
  }

  return new Promise((resolve, reject) => {
    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === 'open') {
        isConnected = true;
        console.log('\x1b[32m[SANDER] Berhasil terhubung ke WhatsApp!\x1b[0m');
        resolve(sock);
      }

      if (connection === 'close') {
        const reason = lastDisconnect?.error?.output?.statusCode;
        isConnected = false;
        if (reason !== DisconnectReason.loggedOut) {
          console.log('\x1b[31m[Koneksi terputus] mencoba reconnect...\x1b[0m');
          startPairing(phoneNumber).then(resolve).catch(reject);
        } else {
          console.log('\x1b[31m[Logged out] hapus folder session lalu pairing ulang.\x1b[0m');
          reject(new Error('Logged out'));
        }
      }
    });
  });
}

function getSock() {
  return sock;
}

function isSanderOn() {
  return isConnected && sock !== null;
}

async function disconnectSander() {
  try {
    if (sock) {
      await sock.logout().catch(() => {});
      await sock.end(undefined).catch(() => {});
      sock = null;
      isConnected = false;
    }
    const sessionPath = path.join(__dirname, 'session');
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true });
    }
    return true;
  } catch (e) {
    console.error('Disconnect error:', e.message);
    return false;
  }
}

module.exports = { startPairing, getSock, isSanderOn, ask, disconnectSander };
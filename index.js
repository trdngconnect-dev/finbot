import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import qrcode from 'qrcode-terminal'
import pino from 'pino'
import { handleMessage } from './src/bot.js'
import { existsSync, mkdirSync } from 'fs'

if (!existsSync('./auth')) mkdirSync('./auth')

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.clear()
      console.log('\n📱 Escaneie o QR code abaixo com o WhatsApp:\n')
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'open') {
      console.clear()
      console.log('✅ FinBot conectado ao WhatsApp!\n')
      console.log('Envie uma mensagem para o número conectado para começar.')
      console.log('Comandos: gastei | recebi | resumo | extrato | saldo | ajuda\n')
    }

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode
      if (code !== DisconnectReason.loggedOut) {
        console.log('Reconectando...')
        start()
      } else {
        console.log('Sessão encerrada. Apague a pasta /auth e reinicie para conectar novamente.')
      }
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return

    for (const msg of messages) {
      if (msg.key.fromMe) continue

      const phone = msg.key.remoteJid
      const body  = msg.message?.conversation
                 || msg.message?.extendedTextMessage?.text
                 || ''

      if (!body) continue

      const reply = await handleMessage(phone, body)
      await sock.sendMessage(phone, { text: reply }, { quoted: msg })
    }
  })
}

start()

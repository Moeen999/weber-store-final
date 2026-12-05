// Store receiving details shown on the payment page. Run once per environment:
//   npm run seed:payment-settings
// Edit the values below when the store's bank / wallet details change.
import 'dotenv/config'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import { PaymentSettings } from '../src/models/PaymentSettings.js'

const lines = (...sentences) => sentences.join('\n')

const settings = {
  bank: {
    enabled: true,
    bankName: 'United Bank Limited (UBL)',
    accountHolderName: '',
    accountNumber: '',
    iban: 'PK63UNIL0109000318671912',
    instructions: lines(
      'Open your banking application.',
      'Select Bank Transfer.',
      "Enter Weber Store's official UBL IBAN shown above.",
      'Transfer the exact payable amount.',
      'Save the successful transaction receipt.',
      'Return to Weber Store and submit your transaction details and payment screenshot.',
    ),
  },
  jazzcash: {
    enabled: true,
    accountHolderName: '',
    receivingIdentifier: 'PK36JCMA3101923000221949',
    identifierLabel: 'JazzCash IBAN',
    instructions: lines(
      'Open the JazzCash application.',
      'Select the appropriate money transfer option.',
      'Enter the official Weber Store JazzCash IBAN shown above.',
      'Confirm the recipient details before sending.',
      'Transfer the exact payable amount and save the successful receipt.',
      'Return to Weber Store and submit the transaction ID and screenshot.',
    ),
  },
  binance: {
    enabled: true,
    paymentType: 'crypto_transfer',
    binancePayId: '',
    cryptocurrency: 'USDT',
    network: 'BNB Smart Chain (BEP20)',
    walletAddress: '0x3ba1be177dd5323c19a2e3906f0764ca9c937956',
    memoTag: '',
    quoteValidityMinutes: 15,
    instructions: lines(
      'Open your wallet and choose Send USDT.',
      'Select BNB Smart Chain (BEP20).',
      'Scan the QR code or copy the verified wallet address shown above.',
      'Verify the asset, network, recipient, and exact amount before sending.',
      'Save the payment confirmation and transaction hash.',
      'Return to Weber Store and submit the transaction details and screenshot.',
    ),
  },
}

if (!env.mongoUri) {
  console.error('MONGODB_URI is missing in backend/.env')
  process.exit(1)
}

await mongoose.connect(env.mongoUri)
const saved = await PaymentSettings.findOneAndUpdate({}, settings, {
  upsert: true,
  new: true,
  setDefaultsOnInsert: true,
}).lean()
await mongoose.disconnect()

console.log('Payment settings saved:')
for (const method of ['bank', 'jazzcash', 'easypaisa', 'binance']) {
  console.log(`  ${method.padEnd(10)} ${saved[method]?.enabled ? 'enabled' : 'disabled'}`)
}

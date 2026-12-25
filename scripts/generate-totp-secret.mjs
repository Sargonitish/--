import crypto from "crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function randomBase32(bytesLen = 20) {
  const bytes = crypto.randomBytes(bytesLen);
  let bits = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    out += ALPHABET[parseInt(bits.slice(i, i + 5), 2)];
  }
  return out;
}

const totpSecret = randomBase32(20);
const sessionSecret = crypto.randomBytes(32).toString("hex");
const label = encodeURIComponent("NitishPortfolio:SuperAdmin");
const issuer = encodeURIComponent("NitishPortfolio");
const otpauthUrl = `otpauth://totp/${label}?secret=${totpSecret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;

console.log("\n=== SUPER ADMIN GOOGLE AUTHENTICATOR SETUP ===\n");
console.log("1. Add these to .env.local AND Vercel Environment Variables:\n");
console.log(`ADMIN_TOTP_SECRET=${totpSecret}`);
console.log(`ADMIN_SESSION_SECRET=${sessionSecret}`);
console.log("\n2. In Google Authenticator app on your phone:");
console.log("   Tap '+' -> 'Enter a setup key' -> Account: NitishPortfolio -> Key:", totpSecret);
console.log("\n   OR open this QR URL in your browser to scan:");
console.log(`   https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(otpauthUrl)}\n`);
